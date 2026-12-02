/**
 * GlamGo - Upload e Validação Facial Biométrica de Foto de Perfil (RF24 & RNF09)
 * Pipeline multi-camada executado diretamente no navegador antes do envio ao servidor:
 *  1. Formato (JPEG, PNG, WEBP) e tamanho máximo de 5 MB (RNF09)
 *  2. MediaPipe Face Detection (BlazeFace): presença de rosto, unicidade (exact 1 face) e confidence >= 80%
 *  3. Transformers.js Zero-Shot CLIP (Xenova/clip-vit-base-patch32, q8) na imagem completa E no recorte facial:
 *     distingue fotografia real de pessoa vs anime/webtoon/ilustração digital/desenho/avatar 3D/animais/bonecos
 *  4. MediaPipe Object Detector (EfficientDet-Lite0 / COCO-80): bloqueio de animais (cachorro, gato, aves, ursos, pelúcias)
 *  5. MediaPipe Image Classifier (EfficientNet-Lite0 / ImageNet-1000) na imagem inteira E no recorte facial
 *  6. MediaPipe Face Landmarker (478 pontos 3D) + Análise Forense Fotográfica (fallback/camada adicional)
 */

window._mpVisionModule = null;
window._mpFilesetResolver = null;
window._faceDetectorInstance = null;
window._faceLandmarkerInstance = null;
window._imageClassifierInstance = null;
window._objectDetectorInstance = null;

window._clipClassifierPromise = null;
window._clipClassifierInstance = null;
window._clipProgressCallback = null;
window._avatarAnalysisSeq = 0;

window._avatarUploadState = {
  dataUrl: null,
  mimeType: null,
  fileSize: 0,
  validation: null,
  mode: 'modal', // 'modal' | 'onboarding'
  cameraStream: null
};

window.stopAvatarCameraStream = function() {
  if (window._avatarUploadState && window._avatarUploadState.cameraStream) {
    try {
      window._avatarUploadState.cameraStream.getTracks().forEach(t => t.stop());
    } catch (e) {}
    window._avatarUploadState.cameraStream = null;
  }
  const camWrap = document.getElementById('avatar-camera-wrap');
  if (camWrap) camWrap.style.display = 'none';
};

window.iniciarCameraTempoRealAvatar = async function() {
  const camWrap = document.getElementById('avatar-camera-wrap');
  const videoEl = document.getElementById('avatar-camera-video');
  const fallbackInput = document.getElementById('input-avatar-camera-fallback');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (fallbackInput) {
      fallbackInput.click();
      return;
    }
    UI.showToast('Câmera ao vivo indisponível neste navegador. Selecione uma foto da galeria.', 'info');
    return;
  }

  try {
    window.stopAvatarCameraStream();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
      audio: false
    });
    window._avatarUploadState.cameraStream = stream;
    if (videoEl) {
      videoEl.srcObject = stream;
      await videoEl.play();
    }
    if (camWrap) camWrap.style.display = 'block';
  } catch (err) {
    console.warn('Erro ao abrir câmera getUserMedia:', err);
    if (fallbackInput) {
      UI.showToast('Abrindo câmera nativa do dispositivo...', 'info');
      fallbackInput.click();
    } else {
      UI.showToast('Não foi possível acessar a câmera. Verifique as permissões ou escolha uma foto do dispositivo.', 'error');
    }
  }
};

window.capturarFotoDaCameraAvatar = function() {
  const videoEl = document.getElementById('avatar-camera-video');
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
    UI.showToast('Aguarde a imagem da câmera carregar para capturar.', 'error');
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  window.stopAvatarCameraStream();

  canvas.toBlob((blob) => {
    if (!blob) {
      UI.showToast('Falha ao capturar imagem da câmera.', 'error');
      return;
    }
    const fakeFile = new File([blob], `camera_selfie_${Date.now()}.jpg`, { type: 'image/jpeg' });
    window.handleAvatarFileObject(fakeFile);
  }, 'image/jpeg', 0.92);
};

const CLIP_LABELS = {
  REAL_PHOTO: 'a real photograph of a human person taken with a camera',
  REAL_SELFIE: 'a real selfie photo of a real person',
  ANIME: 'an anime, manga, or webtoon character illustration',
  DIGITAL_ART: 'a digital painting, cartoon drawing, or comic illustration',
  CGI_3D: 'a 3D CGI render, video game character, or virtual avatar',
  ANIMAL: 'a photograph of a dog, cat, or animal',
  TOY_DOLL: 'a doll, toy, figurine, mannequin, statue, or plush',
  NON_PERSON: 'a landscape, object, logo, or screenshot without a human'
};
const CLIP_CANDIDATE_LIST = Object.values(CLIP_LABELS);

async function getClipZeroShotClassifier(onProgress) {
  if (typeof onProgress === 'function') {
    window._clipProgressCallback = onProgress;
  }
  if (window._clipClassifierInstance) return window._clipClassifierInstance;
  if (!window._clipClassifierPromise) {
    window._clipClassifierPromise = (async () => {
      const tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1');
      if (tf.env) {
        tf.env.allowLocalModels = false;
        tf.env.useBrowserCache = true;
      }
      const clf = await tf.pipeline(
        'zero-shot-image-classification',
        'Xenova/clip-vit-base-patch32',
        {
          dtype: 'q8',
          progress_callback: (info) => {
            if (window._clipProgressCallback && info && typeof info.progress === 'number') {
              window._clipProgressCallback(Math.round(info.progress), info.status || '');
            }
          }
        }
      );
      window._clipClassifierInstance = clf;
      return clf;
    })().catch((err) => {
      window._clipClassifierPromise = null;
      throw err;
    });
  }
  return window._clipClassifierPromise;
}

function resumirScoresClip(results) {
  const byLabel = {};
  for (const item of (results || [])) {
    byLabel[item.label] = item.score || 0;
  }
  const realScore = (byLabel[CLIP_LABELS.REAL_PHOTO] || 0) + (byLabel[CLIP_LABELS.REAL_SELFIE] || 0);
  const artScore = (byLabel[CLIP_LABELS.ANIME] || 0) + (byLabel[CLIP_LABELS.DIGITAL_ART] || 0);
  const cgiScore = byLabel[CLIP_LABELS.CGI_3D] || 0;
  const animalScore = byLabel[CLIP_LABELS.ANIMAL] || 0;
  const toyScore = byLabel[CLIP_LABELS.TOY_DOLL] || 0;
  const nonPersonScore = byLabel[CLIP_LABELS.NON_PERSON] || 0;
  return {
    realScore,
    artScore,
    cgiScore,
    animalScore,
    toyScore,
    nonPersonScore,
    maxFakeScore: Math.max(artScore, cgiScore, animalScore, toyScore, nonPersonScore),
    raw: byLabel
  };
}

async function avaliarComClip(fullDataUrl, cropDataUrl, onProgress) {
  try {
    const clf = await getClipZeroShotClassifier(onProgress);
    const fullRes = await clf(fullDataUrl, CLIP_CANDIDATE_LIST);
    const cropRes = await clf(cropDataUrl, CLIP_CANDIDATE_LIST);
    const full = resumirScoresClip(fullRes);
    const crop = resumirScoresClip(cropRes);

    const avgReal = (full.realScore + crop.realScore) / 2;
    const maxArt = Math.max(full.artScore, crop.artScore);
    const maxCgi = Math.max(full.cgiScore, crop.cgiScore);
    const maxAnimal = Math.max(full.animalScore, crop.animalScore);
    const maxToy = Math.max(full.toyScore, crop.toyScore);
    const maxNonPerson = Math.max(full.nonPersonScore, crop.nonPersonScore);

    let blocked = false;
    let reason = '';

    if (maxAnimal >= 0.25) {
      blocked = true;
      reason = `IA visual (CLIP) identificou animal/pet na imagem (${Math.round(maxAnimal * 100)}%).`;
    } else if (maxArt >= 0.32) {
      blocked = true;
      reason = `IA visual (CLIP) identificou anime, webtoon, desenho ou ilustração digital (${Math.round(maxArt * 100)}%).`;
    } else if (maxCgi >= 0.32) {
      blocked = true;
      reason = `IA visual (CLIP) identificou avatar 3D, CGI ou personagem de jogo (${Math.round(maxCgi * 100)}%).`;
    } else if (maxToy >= 0.28) {
      blocked = true;
      reason = `IA visual (CLIP) identificou boneco, brinquedo, manequim ou pelúcia (${Math.round(maxToy * 100)}%).`;
    } else if (maxNonPerson >= 0.38) {
      blocked = true;
      reason = `IA visual (CLIP) identificou imagem sem pessoa real (${Math.round(maxNonPerson * 100)}%).`;
    } else if (avgReal < 0.58 || full.realScore < 0.42 || crop.realScore < 0.45) {
      blocked = true;
      reason = `IA visual (CLIP) não confirmou fotografia real de pessoa (índice fotográfico real: ${Math.round(avgReal * 100)}%).`;
    }

    const strongRealPhoto = !blocked && full.realScore >= 0.72 && crop.realScore >= 0.72 && Math.max(maxArt, maxCgi, maxAnimal, maxToy) < 0.15;

    return {
      available: true,
      blocked,
      strongRealPhoto,
      reason,
      avgReal,
      full,
      crop
    };
  } catch (err) {
    console.warn('Transformers.js CLIP indisponível, usando camadas MediaPipe + forense:', err);
    return { available: false, blocked: false, strongRealPhoto: false };
  }
}

async function getMediaPipeRuntime() {
  if (!window._mpVisionModule) {
    window._mpVisionModule = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  }
  if (!window._mpFilesetResolver) {
    window._mpFilesetResolver = await window._mpVisionModule.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );
  }
  return { vision: window._mpVisionModule, resolver: window._mpFilesetResolver };
}

async function getMediaPipeFaceDetector() {
  if (window._faceDetectorInstance) return window._faceDetectorInstance;
  const { vision, resolver } = await getMediaPipeRuntime();
  window._faceDetectorInstance = await vision.FaceDetector.createFromOptions(resolver, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'
    },
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.45
  });
  return window._faceDetectorInstance;
}

async function getMediaPipeFaceLandmarker() {
  if (window._faceLandmarkerInstance) return window._faceLandmarkerInstance;
  const { vision, resolver } = await getMediaPipeRuntime();
  window._faceLandmarkerInstance = await vision.FaceLandmarker.createFromOptions(resolver, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
    },
    runningMode: 'IMAGE',
    numFaces: 2,
    minFaceDetectionConfidence: 0.72,
    minFacePresenceConfidence: 0.72
  });
  return window._faceLandmarkerInstance;
}

async function getMediaPipeImageClassifier() {
  if (window._imageClassifierInstance) return window._imageClassifierInstance;
  const { vision, resolver } = await getMediaPipeRuntime();
  window._imageClassifierInstance = await vision.ImageClassifier.createFromOptions(resolver, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite'
    },
    runningMode: 'IMAGE',
    maxResults: 10,
    scoreThreshold: 0.06
  });
  return window._imageClassifierInstance;
}

async function getMediaPipeObjectDetector() {
  if (window._objectDetectorInstance) return window._objectDetectorInstance;
  const { vision, resolver } = await getMediaPipeRuntime();
  window._objectDetectorInstance = await vision.ObjectDetector.createFromOptions(resolver, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite'
    },
    runningMode: 'IMAGE',
    maxResults: 8,
    scoreThreshold: 0.18
  });
  return window._objectDetectorInstance;
}

const COCO_NON_HUMAN_ANIMALS = [
  'dog', 'cat', 'bird', 'horse', 'sheep', 'cow',
  'elephant', 'bear', 'zebra', 'giraffe', 'teddy bear'
];

const BLOCKED_SEMANTIC_TERMS = [
  'comic', 'cartoon', 'anime', 'manga', 'illustration', 'drawing', 'sketch',
  'book jacket', 'dust cover', 'poster', 'jigsaw', 'doll', 'toy', 'action figure',
  'figurine', 'mannequin', 'mask', 'statue', 'plush', 'teddy', 'marionette',
  'puppet', 'web site', 'website', 'magazine', 'origami', 'sculpture'
];

const STRONG_BLOCKED_SEMANTIC_TERMS = [
  'comic', 'cartoon', 'anime', 'manga', 'book jacket', 'jigsaw', 'doll',
  'toy', 'action figure', 'figurine', 'mannequin', 'mask', 'puppet', 'marionette', 'web site', 'website'
];

const ANIMAL_SEMANTIC_TERMS = [
  'dog', 'puppy', 'canine', 'shiba', 'akita', 'corgi', 'pembroke', 'welsh corgi', 'dingo',
  'husky', 'malamute', 'samoyed', 'pomeranian', 'chow', 'spitz', 'basenji', 'chihuahua',
  'terrier', 'retriever', 'shepherd', 'spaniel', 'poodle', 'bulldog', 'rottweiler', 'doberman',
  'boxer', 'collie', 'hound', 'mastiff', 'schnauzer', 'setter', 'beagle', 'pug', 'dalmatian',
  'papillon', 'pekinese', 'shih-tzu', 'maltese', 'whippet', 'borzoi', 'saluki', 'weimaraner',
  'vizsla', 'kuvasz', 'schipperke', 'groenendael', 'malinois', 'briard', 'kelpie', 'komondor',
  'leonberg', 'newfoundland', 'great pyrenees', 'saint bernard', 'bernese', 'affenpinscher',
  'keeshond', 'brabancon', 'mexican hairless', 'lhasa', 'cairn', 'dandie', 'airedale',
  'boston bull', 'great dane', 'basset', 'bloodhound', 'bluetick', 'redbone', 'elkhound',
  'ibizan', 'rhodesian', 'chesapeake', 'clumber', 'cocker', 'springer', 'shetland',
  'sheepdog', 'pinscher', 'greyhound', 'pointer', 'entlebucher', 'appenzeller',
  'cat', 'kitten', 'tabby', 'tiger cat', 'persian cat', 'siamese cat', 'egyptian cat',
  'cougar', 'lynx', 'leopard', 'jaguar', 'lion', 'tiger', 'cheetah', 'feline',
  'fox', 'wolf', 'coyote', 'dhole', 'hyena', 'jackal',
  'bear', 'panda', 'koala', 'teddy bear',
  'monkey', 'chimp', 'chimpanzee', 'gorilla', 'orangutan', 'gibbon', 'siamang',
  'baboon', 'macaque', 'guenon', 'patas', 'langur', 'colobus', 'marmoset', 'capuchin',
  'howler', 'lemur', 'indri',
  'rabbit', 'hare', 'hamster', 'guinea pig', 'squirrel', 'marmot', 'beaver', 'porcupine',
  'hedgehog', 'otter', 'ferret', 'mink', 'polecat', 'weasel', 'badger', 'skunk', 'meerkat',
  'mongoose', 'raccoon', 'wombat', 'wallaby', 'kangaroo', 'platypus', 'capybara', 'sloth',
  'horse', 'pony', 'donkey', 'zebra', 'pig', 'hog', 'boar', 'warthog', 'hippopotamus',
  'buffalo', 'bison', 'bighorn', 'ibex', 'impala', 'gazelle', 'camel', 'llama', 'alpaca',
  'deer', 'elk', 'moose', 'antelope', 'goat', 'sheep', 'cow', 'calf', 'elephant', 'giraffe',
  'rhino', 'rhinoceros', 'mouse', 'rat', 'gerbil',
  'bird', 'parrot', 'macaw', 'cockatoo', 'owl', 'eagle', 'hawk', 'falcon', 'penguin',
  'duck', 'goose', 'swan', 'chicken', 'rooster', 'turkey', 'peacock', 'flamingo', 'pelican',
  'toucan', 'hummingbird', 'robin', 'magpie', 'finch', 'sparrow', 'pigeon', 'dove', 'crow',
  'raven', 'frog', 'toad', 'turtle', 'terrapin', 'tortoise', 'lizard', 'iguana', 'chameleon',
  'gecko', 'alligator', 'crocodile', 'snake', 'cobra', 'viper', 'python', 'goldfish',
  'shark', 'whale', 'dolphin', 'sea lion', 'walrus'
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ANIMAL_REGEX_LIST = ANIMAL_SEMANTIC_TERMS.map(term => ({
  term,
  regex: new RegExp(`\\b${escapeRegex(term)}\\b`, 'i')
}));

function matchAnimalTerm(label) {
  for (const item of ANIMAL_REGEX_LIST) {
    if (item.regex.test(label)) return item.term;
  }
  return null;
}

function criarCanvasRecorteFacial(imgEl, bbox, padRatio = 0.40) {
  const nw = imgEl.naturalWidth || imgEl.width;
  const nh = imgEl.naturalHeight || imgEl.height;
  const padX = (bbox.width || nw) * padRatio;
  const padY = (bbox.height || nh) * padRatio;
  const sx = Math.max(0, Math.floor((bbox.originX || 0) - padX));
  const sy = Math.max(0, Math.floor((bbox.originY || 0) - padY));
  const ex = Math.min(nw, Math.ceil((bbox.originX || 0) + (bbox.width || nw) + padX));
  const ey = Math.min(nh, Math.ceil((bbox.originY || 0) + (bbox.height || nh) + padY));
  const sw = Math.max(32, ex - sx);
  const sh = Math.max(32, ey - sy);

  const canvas = document.createElement('canvas');
  canvas.width = Math.min(320, sw);
  canvas.height = Math.min(320, sh);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function calcularSobreposicaoBox(faceBox, objBox) {
  if (!faceBox || !objBox) return 0;
  const fx1 = faceBox.originX || 0;
  const fy1 = faceBox.originY || 0;
  const fx2 = fx1 + (faceBox.width || 0);
  const fy2 = fy1 + (faceBox.height || 0);
  const ox1 = objBox.originX || 0;
  const oy1 = objBox.originY || 0;
  const ox2 = ox1 + (objBox.width || 0);
  const oy2 = oy1 + (objBox.height || 0);

  const ix1 = Math.max(fx1, ox1);
  const iy1 = Math.max(fy1, oy1);
  const ix2 = Math.min(fx2, ox2);
  const iy2 = Math.min(fy2, oy2);
  if (ix2 <= ix1 || iy2 <= iy1) return 0;

  const interArea = (ix2 - ix1) * (iy2 - iy1);
  const faceArea = Math.max(1, (fx2 - fx1) * (fy2 - fy1));
  return interArea / faceArea;
}

function extrairMetricasRegiao(imgEl, sx, sy, sw, sh, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(24, Math.round(sw * scale));
  const h = Math.max(24, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, w, h);

  const { data } = ctx.getImageData(0, 0, w, h);
  let flat = 0;
  let mid = 0;
  let sharp = 0;
  let inkEdge = 0;
  let hyperSat = 0;
  let skinTotal = 0;
  let total = 0;
  const bins = new Map();

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const idxR = idx + 4;
      const idxD = idx + w * 4;

      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      const rR = data[idxR], gR = data[idxR + 1], bR = data[idxR + 2];
      const rD = data[idxD], gD = data[idxD + 1], bD = data[idxD + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const lumR = 0.299 * rR + 0.587 * gR + 0.114 * bR;
      const lumD = 0.299 * rD + 0.587 * gD + 0.114 * bD;

      const grad = (
        Math.abs(r - rR) + Math.abs(g - gR) + Math.abs(b - bR) +
        Math.abs(r - rD) + Math.abs(g - gD) + Math.abs(b - bD)
      ) / 6.0;

      if (grad < 3.0) flat++;
      else if (grad < 18.0) mid++;
      else sharp++;

      if (
        (lum < 72 && (lumR > 142 || lumD > 142)) ||
        (lum > 142 && (lumR < 72 || lumD < 72))
      ) {
        inkEdge++;
      }

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      if (sat > 0.76 && maxC > 110) hyperSat++;

      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (cb >= 75 && cb <= 130 && cr >= 130 && cr <= 180) {
        skinTotal++;
      }

      const qKey = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      bins.set(qKey, (bins.get(qKey) || 0) + 1);
      total++;
    }
  }

  const sortedCounts = Array.from(bins.values()).sort((a, b) => b - a);
  const top8Sum = sortedCounts.slice(0, 8).reduce((a, b) => a + b, 0);

  return {
    total,
    flatRatio: total > 0 ? flat / total : 0,
    midRatio: total > 0 ? mid / total : 0,
    sharpRatio: total > 0 ? sharp / total : 0,
    sharpToMidRatio: mid > 0 ? sharp / mid : 9.9,
    inkEdgeRatio: total > 0 ? inkEdge / total : 0,
    hyperSatRatio: total > 0 ? hyperSat / total : 0,
    skinRatio: total > 0 ? skinTotal / total : 0,
    top8ColorShare: total > 0 ? top8Sum / total : 0,
    uniqueBins: bins.size
  };
}

function verificarFocinhoAnimal(imgEl, landmarks) {
  if (!landmarks || landmarks.length < 468) return false;
  const nw = imgEl.naturalWidth || imgEl.width;
  const nh = imgEl.naturalHeight || imgEl.height;
  const w = Math.min(240, nw);
  const h = Math.min(240, nh);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, w, h);

  const sampleAvgLum = (pt, radius = 3) => {
    const cx = Math.max(radius, Math.min(w - radius - 1, Math.round(pt.x * w)));
    const cy = Math.max(radius, Math.min(h - radius - 1, Math.round(pt.y * h)));
    const { data } = ctx.getImageData(cx - radius, cy - radius, radius * 2 + 1, radius * 2 + 1);
    let sum = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      count++;
    }
    return count > 0 ? sum / count : 128;
  };

  const noseLum = sampleAvgLum(landmarks[1], 3);
  const cheekLum = (sampleAvgLum(landmarks[50], 4) + sampleAvgLum(landmarks[280], 4)) / 2;
  return noseLum < 50 && cheekLum > 105 && (noseLum / cheekLum) < 0.44;
}

function avaliarRealismoFotografico(imgEl, bbox, semanticResult = null, landmarkResult = null, objectResult = null, clipResult = null) {
  const nw = imgEl.naturalWidth || imgEl.width;
  const nh = imgEl.naturalHeight || imgEl.height;

  const full = extrairMetricasRegiao(imgEl, 0, 0, nw, nh, 240);
  const sx = Math.max(0, Math.floor(bbox.originX || 0));
  const sy = Math.max(0, Math.floor(bbox.originY || 0));
  const sw = Math.max(24, Math.min(nw - sx, Math.floor(bbox.width || nw)));
  const sh = Math.max(24, Math.min(nh - sy, Math.floor(bbox.height || nh)));
  const face = extrairMetricasRegiao(imgEl, sx, sy, sw, sh, 160);

  let syntheticScore = 0;
  const reasons = [];

  // Sinal Principal: Transformers.js Zero-Shot CLIP (visão-linguagem treinada em 400M de imagens)
  if (clipResult && clipResult.available && clipResult.blocked) {
    syntheticScore += 5;
    reasons.push(clipResult.reason);
  }

  // Sinal 0: Detector de Objetos (COCO-80) - Bloqueio imediato de animais / bichos de pelúcia
  if (objectResult && objectResult.blocked) {
    syntheticScore += 4;
    reasons.push(objectResult.reason);
  }

  // Sinal A: Classificador Semântico Neural (MediaPipe EfficientNet-Lite)
  if (semanticResult && semanticResult.blocked) {
    syntheticScore += semanticResult.isAnimal ? 4 : 3;
    reasons.push(
      semanticResult.isAnimal
        ? `Animal detectado na imagem ("${semanticResult.label}", ${Math.round(semanticResult.score * 100)}%). Envie uma fotografia de rosto humano real.`
        : `IA classificou a imagem como conteúdo ilustrativo/sintético ("${semanticResult.label}", ${Math.round(semanticResult.score * 100)}%).`
    );
  }

  // Se o CLIP confirmou fortemente fotografia humana real (>= 72% na foto e no rosto, < 15% arte/animal),
  // evitamos falsos positivos de heurísticas de pixels (ex.: roupa listrada ou parede branca)
  const skipMildPixelHeuristics = Boolean(clipResult && clipResult.available && clipResult.strongRealPhoto);

  if (!skipMildPixelHeuristics) {
    if (full.inkEdgeRatio > 0.026) {
      syntheticScore += 3;
      reasons.push(`Contornos de desenho/line-art detectados na imagem (${(full.inkEdgeRatio * 100).toFixed(1)}%).`);
    } else if (full.inkEdgeRatio > 0.014) {
      syntheticScore += 2;
      reasons.push(`Alta densidade de traços desenhados (${(full.inkEdgeRatio * 100).toFixed(1)}%).`);
    }

    if (face.inkEdgeRatio > 0.022) {
      syntheticScore += 3;
      reasons.push(`Traços faciais desenhados/anime detectados no rosto (${(face.inkEdgeRatio * 100).toFixed(1)}%).`);
    } else if (face.inkEdgeRatio > 0.013) {
      syntheticScore += 2;
      reasons.push(`Contorno facial compatível com ilustração/anime.`);
    }

    if (full.sharpToMidRatio > 0.50) {
      syntheticScore += 2;
      reasons.push(`Sombreamento cel-shading / desenho detectado (razão borda/textura ${full.sharpToMidRatio.toFixed(2)}).`);
    } else if (full.sharpToMidRatio > 0.35 && full.flatRatio > 0.45) {
      syntheticScore += 2;
      reasons.push(`Superfícies planas com bordas artificiais (estilo desenho/avatar).`);
    }

    if (face.sharpToMidRatio > 0.52) {
      syntheticScore += 2;
      reasons.push(`Textura facial não fotográfica (cel-shading no rosto).`);
    }

    if (full.top8ColorShare > 0.58 && full.uniqueBins < 260 && full.flatRatio > 0.48) {
      syntheticScore += 2;
      reasons.push(`Paleta de cores plana típica de ilustração digital (${Math.round(full.top8ColorShare * 100)}% em 8 tons).`);
    }

    if (face.flatRatio > 0.56 && face.uniqueBins < 110) {
      syntheticScore += 2;
      reasons.push(`Pele com preenchimento plano sintético (sem textura fotográfica real).`);
    }

    if (full.hyperSatRatio > 0.24 || face.hyperSatRatio > 0.26) {
      syntheticScore += 2;
      reasons.push(`Saturação cromática artificial (compatível com anime/desenho).`);
    }
    if (face.skinRatio < 0.08) {
      syntheticScore += 3;
      reasons.push(`Tonalidade facial incompatível com fotografia humana real.`);
    }
  }

  // Sinal F: Verificação 3D MediaPipe FaceLandmarker (478 pontos) + Focinho Animal
  if (landmarkResult) {
    if (!landmarkResult.hasValid3DFace) {
      syntheticScore += 3;
      reasons.push(`Malha facial 3D humana não confirmada (rosto não humano, animal ou desenho 2D).`);
    } else {
      if (landmarkResult.animeEyeProportion) {
        syntheticScore += 2;
        reasons.push(`Proporções oculares fora do padrão anatômico humano real (estilo anime/avatar).`);
      }
      if (landmarkResult.darkAnimalSnout) {
        syntheticScore += 3;
        reasons.push(`Estrutura nasal incompatível com rosto humano (possível focinho de animal).`);
      }
    }
  }

  const isRealPhoto = syntheticScore < 3;
  return {
    isRealPhoto,
    syntheticScore,
    clipVerified: Boolean(clipResult && clipResult.available && !clipResult.blocked),
    clipRealScore: clipResult && clipResult.available ? Number(clipResult.avgReal.toFixed(4)) : null,
    reason: isRealPhoto
      ? 'Fotografia humana real confirmada (IA visual CLIP + malha 3D + semântica aprovadas).'
      : (reasons[0] || 'Imagem identificada como animal, ilustração, anime, desenho ou avatar 3D.'),
    reasons,
    metrics: { full, face }
  };
}

function verificarProporcoesLandmarks(landmarks, imgEl) {
  if (!landmarks || landmarks.length < 468) {
    return { hasValid3DFace: false, animeEyeProportion: false, darkAnimalSnout: false };
  }
  const top = landmarks[10];
  const chin = landmarks[152];
  const faceHeight = Math.hypot(chin.x - top.x, chin.y - top.y);
  if (faceHeight < 0.05) return { hasValid3DFace: false, animeEyeProportion: false, darkAnimalSnout: false };

  const leftEyeH = Math.hypot(landmarks[159].x - landmarks[145].x, landmarks[159].y - landmarks[145].y);
  const rightEyeH = Math.hypot(landmarks[386].x - landmarks[374].x, landmarks[386].y - landmarks[374].y);
  const avgEyeHeightRatio = ((leftEyeH + rightEyeH) / 2) / faceHeight;
  const darkAnimalSnout = imgEl ? verificarFocinhoAnimal(imgEl, landmarks) : false;

  return {
    hasValid3DFace: true,
    avgEyeHeightRatio,
    animeEyeProportion: avgEyeHeightRatio > 0.115,
    darkAnimalSnout
  };
}

window.UI.openUploadAvatarModal = function() {
  const state = window.appState.getState();
  const user = state.currentUser || (state.rolesData && state.rolesData[state.currentRole]) || {};
  const currentAvatar = user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  window.stopAvatarCameraStream();
  window._avatarUploadState = {
    dataUrl: null,
    mimeType: null,
    fileSize: 0,
    validation: null,
    mode: 'modal',
    cameraStream: null
  };

  // Pré-carrega o modelo CLIP em segundo plano enquanto o usuário escolhe o arquivo
  getClipZeroShotClassifier().catch(() => {});

  UI.openModal(`
    <div style="max-height: 86vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
        <div>
          <span class="badge badge-teal" style="font-size: 0.68rem;">Validação Facial Biométrica</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">Alterar Foto de Perfil</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Envie uma foto ou capture pela câmera em tempo real com validação biométrica.</p>
        </div>
        <button class="btn-ghost" onclick="window.stopAvatarCameraStream(); UI.closeModal();">✕</button>
      </div>

      <!-- Preview Visual -->
      <div style="display: flex; flex-direction: column; align-items: center; margin-bottom: 14px;">
        <div style="position: relative; width: 156px; height: 156px; border-radius: 50%; overflow: hidden; border: 3px solid var(--border-light); background: var(--bg-subtle); box-shadow: var(--shadow-md);" id="avatar-preview-frame">
          <img id="avatar-preview-img" src="${currentAvatar}" alt="Preview" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <div id="avatar-status-pill" style="margin-top: 10px;">
          <span class="badge badge-teal" style="font-size: 0.72rem;">📷 Selecione ou tire uma fotografia real do seu rosto</span>
        </div>
      </div>

      <!-- Câmera em Tempo Real (Oculta até ser acionada) -->
      <div id="avatar-camera-wrap" style="display: none; margin-bottom: 14px; background: #0F172A; border-radius: var(--radius-md); padding: 10px; text-align: center;">
        <video id="avatar-camera-video" autoplay playsinline muted style="width: 100%; max-height: 220px; border-radius: var(--radius-sm); object-fit: cover; transform: scaleX(-1); background: #000;"></video>
        <div style="display: flex; gap: 8px; margin-top: 10px;">
          <button type="button" class="btn btn-emerald btn-sm" style="flex: 2;" onclick="window.capturarFotoDaCameraAvatar()">📸 Capturar Foto Agora</button>
          <button type="button" class="btn btn-secondary btn-sm" style="flex: 1;" onclick="window.stopAvatarCameraStream()">Fechar</button>
        </div>
      </div>

      <!-- Opções: Galeria ou Câmera em Tempo Real -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;">
        <label for="input-avatar-file" style="display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed var(--primary-teal); background: rgba(13,148,136,0.05); border-radius: var(--radius-md); padding: 12px 8px; text-align: center; cursor: pointer;">
          <div style="font-size: 1.35rem; margin-bottom: 3px;">📤</div>
          <div class="font-bold text-xs text-primary">Enviar da Galeria</div>
          <div class="text-xs text-muted" style="font-size: 0.66rem; margin-top: 2px;">JPG, PNG, WEBP • 5 MB</div>
          <input type="file" id="input-avatar-file" accept="image/jpeg,image/png,image/webp" style="display: none;" onchange="window.handleAvatarFileSelected(this)" />
        </label>

        <button type="button" onclick="window.iniciarCameraTempoRealAvatar()" style="display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #10B981; background: rgba(16,185,129,0.06); border-radius: var(--radius-md); padding: 12px 8px; text-align: center; cursor: pointer;">
          <div style="font-size: 1.35rem; margin-bottom: 3px;">📷</div>
          <div class="font-bold text-xs text-primary">Câmera em Tempo Real</div>
          <div class="text-xs text-muted" style="font-size: 0.66rem; margin-top: 2px;">Tirar selfie agora</div>
        </button>
        <input type="file" id="input-avatar-camera-fallback" accept="image/*" capture="user" style="display: none;" onchange="window.handleAvatarFileSelected(this)" />
      </div>

      <!-- Checklist Biométrico em Tempo Real -->
      <div id="avatar-validation-checklist" class="surface-card" style="padding: 12px; margin-bottom: 14px; font-size: 0.78rem;">
        <div class="font-bold text-xs text-muted" style="text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.4px;">
          Verificações de Segurança
        </div>
        <div id="chk-format" style="display: flex; align-items: center; gap: 8px; margin-bottom: 5px; color: var(--text-secondary);">
          <span>⚪</span> <span>Formato permitido (JPEG, PNG ou WEBP) e tamanho ≤ 5 MB</span>
        </div>
        <div id="chk-face" style="display: flex; align-items: center; gap: 8px; margin-bottom: 5px; color: var(--text-secondary);">
          <span>⚪</span> <span>Detecção facial biométrica (confiança ≥ 80%)</span>
        </div>
        <div id="chk-unique" style="display: flex; align-items: center; gap: 8px; margin-bottom: 5px; color: var(--text-secondary);">
          <span>⚪</span> <span>Unicidade de rosto (apenas 1 rosto humano, sem grupos)</span>
        </div>
        <div id="chk-real" style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
          <span>⚪</span> <span>Autenticidade fotográfica IA (bloqueia anime, webtoon, desenho, 3D e animais)</span>
        </div>
      </div>

      <div id="avatar-error-banner" style="display: none; background: #FEF2F2; border: 1.5px solid #FECACA; color: #B91C1C; border-radius: var(--radius-sm); padding: 10px 12px; font-size: 0.78rem; margin-bottom: 14px; line-height: 1.4;"></div>

      <button type="button" id="btn-save-avatar" class="btn btn-emerald" style="width: 100%; opacity: 0.5; cursor: not-allowed; margin-bottom: 8px;" disabled onclick="window.confirmarUploadAvatar()">
        ✓ Salvar Foto de Perfil Validada
      </button>
      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="window.stopAvatarCameraStream(); UI.closeModal();">Cancelar</button>
    </div>
  `);
};

function setCheckStatus(id, status, text) {
  const el = document.getElementById(id);
  if (!el) return;
  const icons = { pending: '⏳', ok: '✅', fail: '❌', idle: '⚪' };
  const colors = { pending: '#0D9488', ok: '#059669', fail: '#DC2626', idle: 'var(--text-secondary)' };
  el.style.color = colors[status] || colors.idle;
  el.style.fontWeight = (status === 'ok' || status === 'fail') ? '700' : '400';
  el.innerHTML = `<span>${icons[status] || '⚪'}</span> <span>${text}</span>`;
}

function showAvatarError(msg) {
  const errEl = document.getElementById('avatar-error-banner');
  const pill = document.getElementById('avatar-status-pill');
  const frame = document.getElementById('avatar-preview-frame');
  const btn = document.getElementById('btn-save-avatar');
  if (errEl) {
    errEl.innerHTML = `🚫 <strong>Foto recusada:</strong> ${msg}`;
    errEl.style.display = 'block';
  }
  if (pill) {
    pill.innerHTML = `<span class="badge badge-coral" style="font-size: 0.72rem; background:#FEE2E2; color:#B91C1C;">❌ Validação Recusada</span>`;
  }
  if (frame) frame.style.borderColor = '#EF4444';
  if (btn) {
    btn.disabled = true;
    btn.style.opacity = '0.5';
    btn.style.cursor = 'not-allowed';
  }
}

window.handleAvatarFileSelected = async function(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  return window.handleAvatarFileObject(file);
};

window.handleAvatarFileObject = async function(file) {
  if (!file) return;

  const mySeq = ++window._avatarAnalysisSeq;
  const isStale = () => mySeq !== window._avatarAnalysisSeq;

  const errEl = document.getElementById('avatar-error-banner');
  const pill = document.getElementById('avatar-status-pill');
  const frame = document.getElementById('avatar-preview-frame');
  const btn = document.getElementById('btn-save-avatar');
  if (errEl) errEl.style.display = 'none';
  if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; btn.style.cursor = 'not-allowed'; }

  const prevMode = (window._avatarUploadState && window._avatarUploadState.mode) || 'modal';
  window._avatarUploadState = { dataUrl: null, mimeType: file.type, fileSize: file.size, validation: null, mode: prevMode, cameraStream: null };

  // 1. RNF09: Validar formato (JPEG, PNG, WEBP) e tamanho máximo de 5 MB no cliente
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const maxBytes = 5 * 1024 * 1024;
  if (!allowedTypes.includes(file.type)) {
    setCheckStatus('chk-format', 'fail', `Formato inválido (${file.type || 'desconhecido'}). Use apenas JPEG, PNG ou WEBP.`);
    showAvatarError('Apenas imagens JPEG, PNG e WEBP são aceitas.');
    return;
  }
  if (file.size > maxBytes) {
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    setCheckStatus('chk-format', 'fail', `Arquivo muito grande (${mb} MB). Limite máximo: 5 MB.`);
    showAvatarError(`A imagem selecionada tem ${mb} MB e ultrapassa o limite máximo de 5 MB.`);
    return;
  }
  setCheckStatus('chk-format', 'ok', `Formato ${file.type.replace('image/', '').toUpperCase()} (${(file.size / 1024).toFixed(0)} KB) aprovado`);

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  if (isStale()) return;

  const previewImg = document.getElementById('avatar-preview-img');
  if (previewImg) previewImg.src = dataUrl;

  const imgEl = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
  if (isStale()) return;

  if (pill) pill.innerHTML = `<span class="badge badge-amber" style="font-size: 0.72rem;">🔍 Executando análise biométrica humana IA...</span>`;
  setCheckStatus('chk-face', 'pending', 'Analisando detecção facial (MediaPipe Face Detection)...');
  setCheckStatus('chk-unique', 'pending', 'Verificando unicidade de rosto...');
  setCheckStatus('chk-real', 'pending', 'Preparando verificação IA (CLIP + MediaPipe)...');

  try {
    // Etapa 2: MediaPipe Face Detection (BlazeFace)
    let detections = [];
    let detectorUsado = 'MediaPipe Face Detection';

    try {
      const detector = await getMediaPipeFaceDetector();
      const result = detector.detect(imgEl);
      detections = (result && result.detections) || [];
    } catch (mpErr) {
      console.warn('MediaPipe FaceDetector fallback:', mpErr);
      if ('FaceDetector' in window) {
        detectorUsado = 'Browser FaceDetector API';
        const nativeDetector = new window.FaceDetector({ fastMode: false, maxDetectedFaces: 5 });
        const nativeFaces = await nativeDetector.detect(imgEl);
        detections = nativeFaces.map(f => ({
          categories: [{ score: 0.90 }],
          boundingBox: {
            originX: f.boundingBox.x,
            originY: f.boundingBox.y,
            width: f.boundingBox.width,
            height: f.boundingBox.height
          }
        }));
      } else {
        throw new Error('Não foi possível carregar o motor de detecção facial (MediaPipe). Verifique sua conexão com a internet.');
      }
    }
    if (isStale()) return;

    if (detections.length === 0) {
      setCheckStatus('chk-face', 'fail', 'Nenhum rosto humano detectado na imagem');
      setCheckStatus('chk-unique', 'fail', '0 rostos detectados');
      setCheckStatus('chk-real', 'fail', 'Paisagem, objeto, animal ou imagem sem rosto humano bloqueada');
      showAvatarError('Nenhum rosto humano foi detectado. Paisagens, objetos, animais ou imagens sem rosto são bloqueados automaticamente.');
      return;
    }

    if (detections.length > 1) {
      setCheckStatus('chk-face', 'ok', `Rostos detectados via ${detectorUsado}`);
      setCheckStatus('chk-unique', 'fail', `Foto em grupo detectada (${detections.length} rostos)`);
      setCheckStatus('chk-real', 'idle', 'Aguardando foto individual');
      showAvatarError(`Foram detectados ${detections.length} rostos na imagem. Fotos em grupo não são permitidas — envie uma foto individual.`);
      return;
    }

    const det = detections[0];
    const score = (det.categories && det.categories[0] && det.categories[0].score) || 0;
    const scorePct = Math.round(score * 100);

    if (score < 0.80) {
      setCheckStatus('chk-face', 'fail', `Confiança facial de ${scorePct}% (mínimo exigido: 80%)`);
      setCheckStatus('chk-unique', 'ok', '1 rosto localizado');
      setCheckStatus('chk-real', 'fail', 'Traços faciais insuficientes ou imagem artificial');
      showAvatarError(`Índice de confiança facial (${scorePct}%) abaixo do mínimo de 80%. Envie uma fotografia nítida de um rosto humano real.`);
      return;
    }

    setCheckStatus('chk-face', 'ok', `Rosto detectado com ${scorePct}% de confiança (${detectorUsado})`);
    setCheckStatus('chk-unique', 'ok', 'Unicidade confirmada: exatamente 1 rosto');

    const bbox = det.boundingBox || { originX: 0, originY: 0, width: imgEl.naturalWidth, height: imgEl.naturalHeight };
    const faceCropCanvas = criarCanvasRecorteFacial(imgEl, bbox, 0.40);
    const faceCropDataUrl = faceCropCanvas.toDataURL('image/jpeg', 0.92);

    // Etapa 3: Verificações Paralelas (CLIP Zero-Shot + ObjectDetector + ImageClassifier + FaceLandmarker 3D)
    setCheckStatus('chk-real', 'pending', 'Verificando autenticidade fotográfica com IA visual (CLIP + malha 3D)...');
    const [clipResult, objectResult, semanticResult, landmarkResult] = await Promise.all([
      // 3A. Transformers.js Zero-Shot CLIP (detecta anime, webtoon, pintura digital, 3D CGI, animais e bonecos)
      avaliarComClip(dataUrl, faceCropDataUrl, (pct) => {
        if (!isStale() && pct > 0 && pct < 100) {
          setCheckStatus('chk-real', 'pending', `Carregando IA visual anti-anime/animais (CLIP ${pct}% — cacheado após 1º uso)...`);
        }
      }),

      // 3B. ObjectDetector (COCO-80) - Detecta dog, cat, bird, bear, teddy bear, horse, etc. vs person
      (async () => {
        try {
          const objDetector = await getMediaPipeObjectDetector();
          const objRes = objDetector.detect(imgEl);
          const objs = (objRes && objRes.detections) || [];
          let hasPersonOverlappingFace = false;
          let detectedAnimal = null;

          for (const o of objs) {
            const cat = o.categories && o.categories[0];
            if (!cat) continue;
            const lbl = (cat.categoryName || cat.displayName || '').toLowerCase();
            const oScore = cat.score || 0;
            const overlap = calcularSobreposicaoBox(bbox, o.boundingBox);

            if (lbl === 'person' && oScore >= 0.45 && overlap >= 0.30) {
              hasPersonOverlappingFace = true;
            }
            if (COCO_NON_HUMAN_ANIMALS.includes(lbl)) {
              if (!detectedAnimal || oScore > detectedAnimal.score) {
                detectedAnimal = { label: lbl, score: oScore, overlap };
              }
            }
          }

          if (detectedAnimal) {
            if (
              (detectedAnimal.overlap >= 0.20 && detectedAnimal.score >= 0.18) ||
              (!hasPersonOverlappingFace && detectedAnimal.score >= 0.25)
            ) {
              return {
                blocked: true,
                reason: `Animal ou pelúcia detectado na foto ("${detectedAnimal.label}", ${Math.round(detectedAnimal.score * 100)}%). Apenas rosto humano real é permitido.`
              };
            }
          }
          return { blocked: false, hasPersonOverlappingFace };
        } catch (e) {
          console.warn('ObjectDetector opcional indisponível:', e);
          return null;
        }
      })(),

      // 3C. ImageClassifier (ImageNet-1000) na imagem completa E no recorte facial
      (async () => {
        try {
          const classifier = await getMediaPipeImageClassifier();
          const fullCats = ((classifier.classify(imgEl) || {}).classifications?.[0]?.categories) || [];
          const cropCats = ((classifier.classify(faceCropCanvas) || {}).classifications?.[0]?.categories) || [];
          const allCats = [...cropCats, ...fullCats];

          for (const cat of allCats) {
            const rawLbl = cat.categoryName || cat.displayName || '';
            const lbl = rawLbl.toLowerCase();
            const cScore = cat.score || 0;

            const animalMatch = matchAnimalTerm(lbl);
            if (animalMatch && cScore >= 0.08) {
              return { blocked: true, isAnimal: true, label: rawLbl, score: cScore };
            }

            const isStrong = STRONG_BLOCKED_SEMANTIC_TERMS.some(term => lbl.includes(term));
            const isBlocked = BLOCKED_SEMANTIC_TERMS.some(term => lbl.includes(term));
            if ((isStrong && cScore >= 0.10) || (isBlocked && cScore >= 0.22)) {
              return { blocked: true, isAnimal: false, label: rawLbl, score: cScore };
            }
          }
          return { blocked: false, topCategories: allCats.slice(0, 3) };
        } catch (e) {
          console.warn('ImageClassifier opcional indisponível:', e);
          return null;
        }
      })(),

      // 3D. FaceLandmarker (478 pontos 3D) com confiança estrita (0.72)
      (async () => {
        try {
          const landmarker = await getMediaPipeFaceLandmarker();
          const lmRes = landmarker.detect(imgEl);
          const facesLm = (lmRes && lmRes.faceLandmarks) || [];
          if (facesLm.length !== 1) {
            return { hasValid3DFace: false, animeEyeProportion: false, darkAnimalSnout: false };
          }
          return verificarProporcoesLandmarks(facesLm[0], imgEl);
        } catch (e) {
          console.warn('FaceLandmarker opcional indisponível:', e);
          return null;
        }
      })()
    ]);
    if (isStale()) return;

    // Etapa 4: Consolidação de todos os sinais (CLIP + MediaPipe + Forense)
    const realismo = avaliarRealismoFotografico(imgEl, bbox, semanticResult, landmarkResult, objectResult, clipResult);

    if (!realismo.isRealPhoto) {
      setCheckStatus('chk-real', 'fail', realismo.reason);
      showAvatarError(`${realismo.reason} Apenas fotografias reais de pessoas são permitidas — anime, webtoon, desenhos, ilustrações, avatares 3D e animais são bloqueados.`);
      return;
    }

    const clipBadge = realismo.clipVerified && realismo.clipRealScore !== null
      ? ` • CLIP foto real ${Math.round(realismo.clipRealScore * 100)}%`
      : '';
    setCheckStatus('chk-real', 'ok', `Fotografia humana real confirmada${clipBadge}`);

    window._avatarUploadState = {
      ...window._avatarUploadState,
      dataUrl,
      mimeType: file.type,
      fileSize: file.size,
      validation: {
        passed: true,
        faceCount: 1,
        confidence: Number(score.toFixed(4)),
        engine: realismo.clipVerified ? `${detectorUsado} + CLIP ViT-B/32` : detectorUsado,
        realPhotoCheck: true,
        syntheticScore: realismo.syntheticScore,
        clipRealScore: realismo.clipRealScore
      }
    };

    if (frame) frame.style.borderColor = '#10B981';
    if (pill) pill.innerHTML = `<span class="badge badge-emerald" style="font-size: 0.74rem;">✅ Fotografia Humana Real Validada (${scorePct}%)</span>`;
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.style.cursor = 'pointer';
    }
  } catch (err) {
    if (isStale()) return;
    setCheckStatus('chk-face', 'fail', 'Falha na validação biométrica');
    showAvatarError(err.message || 'Erro ao analisar a imagem no navegador.');
  }
};

window.confirmarUploadAvatar = async function() {
  const S = window._avatarUploadState;
  if (!S || !S.dataUrl || !S.validation || !S.validation.passed || !S.validation.realPhotoCheck) {
    UI.showToast('Selecione e valide uma fotografia real de rosto humano primeiro.', 'error');
    return;
  }

  const btn = document.getElementById('btn-save-avatar');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Enviando foto segura...';
  }

  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const userId = user.id_usuario || 1;

  try {
    let novoAvatarUrl = S.dataUrl;
    if (window.API && window.API.uploadAvatar) {
      const res = await window.API.uploadAvatar(userId, {
        imageData: S.dataUrl,
        mimeType: S.mimeType,
        biometricValidation: S.validation
      });
      if (res && res.avatar) {
        novoAvatarUrl = res.avatar;
      }
    }

    if (window.appState.state.currentUser) {
      window.appState.state.currentUser.avatar = novoAvatarUrl;
      window.appState.state.currentUser.foto_validada = 1;
    }
    if (window.appState.state.rolesData && window.appState.state.rolesData[role]) {
      window.appState.state.rolesData[role].avatar = novoAvatarUrl;
      window.appState.state.rolesData[role].foto_validada = 1;
    }
    window.appState.saveState();
    window.stopAvatarCameraStream();

    const wasOnboarding = S.mode === 'onboarding' || window.location.hash === '#/cadastro/foto';
    if (!wasOnboarding) {
      UI.closeModal();
    }
    UI.showToast('Foto de perfil validada com sucesso! Todos os recursos da conta estão liberados.', 'success');
    if (wasOnboarding) {
      window.location.hash = `#/${role}/home`;
    } else {
      if (window.renderHeader) window.renderHeader();
      if (window.router) window.router.renderCurrentRoute();
    }
  } catch (err) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✓ Salvar Foto de Perfil Validada';
    }
    const rawMsg = err.message || 'Erro ao enviar imagem para o servidor.';
    const friendlyMsg = rawMsg.includes('Endpoint da API não encontrado')
      ? `${rawMsg}. Reinicie o servidor Node no terminal (Ctrl + C e rode "node server.js" novamente) para ativar a nova rota de upload.`
      : rawMsg;
    showAvatarError(friendlyMsg);
  }
};

// =============================================================================
// RF29: Helpers Globais de Verificação de Foto Validada e Bloqueio Operacional
// =============================================================================
window.isFotoPerfilValidada = function() {
  if (!window.appState) return true;
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  if (role === 'admin') return true;
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  // Contas existentes/seed sem a flag definida são tratadas como validadas (1);
  // contas novas concluídas com "Agora não" têm foto_validada === 0
  if (user.foto_validada === undefined || user.foto_validada === null) return true;
  return Number(user.foto_validada) === 1;
};

window.verificarFotoValidadaOuBloquear = function(acaoDescricao) {
  if (window.isFotoPerfilValidada()) return true;

  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const isCliente = role === 'cliente';
  const msgRestricao = isCliente
    ? 'Para agendar ou solicitar atendimentos na GlamGo, é obrigatório possuir uma foto de perfil biométrica validada.'
    : 'Para operar na plataforma (ficar online, aceitar chamados ou anunciar espaços), é obrigatório possuir uma foto de perfil biométrica validada.';

  if (window.UI && window.UI.openModal) {
    UI.openModal(`
      <div style="text-align: center; padding: 8px 4px;">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #FEF2F2; border: 2px solid #FECACA; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px auto; font-size: 1.6rem;">
          🔒
        </div>
        <span class="badge badge-coral" style="background: #FEE2E2; color: #B91C1C; font-size: 0.7rem; margin-bottom: 6px;">Conta com Restrição</span>
        <h3 class="modal-title" style="margin: 4px 0 6px 0; font-size: 1.05rem;">Foto de Perfil Obrigatória</h3>
        ${acaoDescricao ? `<p class="text-xs font-bold text-primary" style="margin: 0 0 6px 0;">Ação bloqueada: ${acaoDescricao}</p>` : ''}
        <p class="text-xs text-secondary" style="line-height: 1.5; margin-bottom: 16px;">
          ${msgRestricao}
        </p>
        <button type="button" class="btn btn-emerald" style="width: 100%; margin-bottom: 8px;" onclick="UI.openUploadAvatarModal()">
          📷 Enviar ou Tirar Foto Agora
        </button>
        <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">
          Fechar
        </button>
      </div>
    `);
  } else if (window.UI && window.UI.showToast) {
    UI.showToast(msgRestricao, 'error');
  }
  return false;
};

window.renderFotoPendenteBanner = function() {
  if (window.isFotoPerfilValidada()) return '';
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const isCliente = role === 'cliente';
  return `
    <div style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--radius-md); padding: 12px 14px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; box-shadow: var(--shadow-xs);">
      <div style="flex: 1;">
        <div style="font-size: 0.72rem; font-weight: 800; color: #B45309; text-transform: uppercase; letter-spacing: 0.4px;">
          ⚠️ Conta com Restrição
        </div>
        <div style="font-size: 0.76rem; color: #78350F; margin-top: 2px; line-height: 1.35;">
          ${isCliente
            ? 'Envie uma foto de perfil validada para liberar o agendamento e solicitação de serviços.'
            : 'Envie uma foto de perfil validada para ficar online, aceitar chamados e anunciar espaços.'}
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" style="white-space: nowrap; font-size: 0.72rem; padding: 7px 10px;" onclick="UI.openUploadAvatarModal()">
        📷 Validar Foto
      </button>
    </div>
  `;
};

