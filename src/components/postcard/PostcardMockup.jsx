import { useEffect, useMemo, useRef, useState } from "react";
import { readPostcardImage } from "./postcardArtwork.js";
import { getProportionalFold, isHorizontalFold } from "./postcardFold.js";
import "./postcard.css";

const copy = {
  ru: {
    title: "3D-мокапы", caseTitle: "Открытка", intro: "Посмотрите, как ваш макет будет выглядеть в печати и в натуральную величину на столе.",
    artwork: "Изображения для печати", outside: "Снаружи", inside: "Внутри",
    outsideHint: "Слева оборот, справа обложка", insideHint: "Левая и правая страницы",
    outsideHorizontal: "Сверху оборот, снизу обложка", insideHorizontal: "Верхняя и нижняя страницы",
    fold: "Сгиб", shortEdge: "По короткой стороне", longEdge: "По длинной стороне",
    upload: "Выбрать файл", demo: "Пример", remove: "Убрать файл",
    reading: "Читаем изображение…", fileError: "Не удалось открыть изображение. Попробуйте PNG, JPG, WebP или AVIF.",
    size: "Размер в сложенном виде", manual: "Вручную", proportional: "По пропорциям изображения",
    width: "Ширина, мм", height: "Высота, мм", enter: "Известная сторона",
    ratioSource: "Пропорции разворота берём из внешнего изображения. Если загружено только внутреннее, используем его.",
    needImage: "Загрузите изображение разворота, чтобы рассчитать вторую сторону.",
    invalidSize: "Укажите размеры от 20 до 1000 мм.",
    incompatibleFold: "Пропорции разворота подходят только для сгиба по длинной стороне. Выберите его или задайте размер вручную.",
    mismatched: "Изображение с другими пропорциями вписано в разворот с полями.",
    privacy: "Файлы обрабатываются на этом устройстве.",
    building: "Готовим 3D-модель…", error: "Не удалось показать открытку. Попробуйте другой файл или браузер с WebGL.",
    retry: "Повторить", gesture: "Вращайте перетаскиванием, приближайте щипком или колесом.",
    pause: "Пауза", play: "Воспроизвести", ar: "Поставить в AR", arOpening: "Открываем AR…",
    arHint: "Наведите камеру на стол и выберите точку размещения.",
    arUnavailable: "Для AR откройте эту страницу в Safari на iPhone или iPad либо в Chrome на Android с ARCore.",
    arInsecure: "Для запуска AR откройте страницу по HTTPS.",
    arError: "AR не запустилась. Проверьте доступ к камере и попробуйте снова.",
    appleError: "Не удалось подготовить открытку для Quick Look. Попробуйте ещё раз.",
    folded: "В сложенном виде", mm: "мм",
  },
  en: {
    title: "3D mockups", caseTitle: "Greeting card", intro: "See how your design will look in print and preview it at actual size on a table.",
    artwork: "Print artwork", outside: "Outside", inside: "Inside",
    outsideHint: "Back on the left, front on the right", insideHint: "Left and right pages",
    outsideHorizontal: "Back at the top, front at the bottom", insideHorizontal: "Top and bottom pages",
    fold: "Fold", shortEdge: "Along the short edge", longEdge: "Along the long edge",
    upload: "Choose file", demo: "Sample", remove: "Remove file",
    reading: "Reading image…", fileError: "Could not open this image. Try PNG, JPG, WebP or AVIF.",
    size: "Folded size", manual: "Manual", proportional: "From image proportions",
    width: "Width, mm", height: "Height, mm", enter: "Known side",
    ratioSource: "Uses the outside spread’s proportions, or the inside spread if it’s the only image uploaded.",
    needImage: "Upload a spread to calculate the other side.",
    invalidSize: "Enter dimensions between 20 and 1000 mm.",
    incompatibleFold: "This spread’s proportions only work with a long-edge fold. Choose it or enter the size manually.",
    mismatched: "Artwork with different proportions is fitted to the spread with margins.",
    privacy: "Files are processed on this device.",
    building: "Preparing the 3D model…", error: "Could not display the card. Try another file or a browser with WebGL.",
    retry: "Try again", gesture: "Drag to rotate. Pinch or scroll to zoom.",
    pause: "Pause", play: "Play", ar: "Place in AR", arOpening: "Opening AR…",
    arHint: "Point the camera at a table and choose where to place the card.",
    arUnavailable: "For AR, open this page in Safari on iPhone or iPad, or in Chrome on an ARCore-compatible Android.",
    arInsecure: "Open this page over HTTPS to start AR.",
    arError: "AR could not start. Check camera permission and try again.",
    appleError: "Could not prepare the card for Quick Look. Try again.",
    folded: "Folded", mm: "mm",
  },
};

const MIN_SIZE = 20;
const MAX_SIZE = 1000;
const formatSize = (value) => Number(value.toFixed(1));
const validSize = (value) => Number.isFinite(value) && value >= MIN_SIZE && value <= MAX_SIZE;
const supportsQuickLook = () => document.createElement("a").relList.supports?.("ar") === true;

function ArtworkInput({ label, hint, artwork, onChange, t }) {
  const pendingRequest = useRef(0);
  const [status, setStatus] = useState("");

  async function load(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const request = ++pendingRequest.current;
    setStatus("reading");
    try {
      const upload = await readPostcardImage(file);
      if (request !== pendingRequest.current) return;
      onChange(upload);
      setStatus("");
    } catch {
      if (request === pendingRequest.current) setStatus("fileError");
    }
  }

  function remove() {
    pendingRequest.current += 1;
    onChange(null);
    setStatus("");
  }

  return (
    <div className="postcard__upload">
      <label className="postcard__file">
        <span className="postcard__file-label">{label}</span>
        <span className="postcard__hint">{hint}</span>
        <span className="postcard__file-action">{t.upload}</span>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/avif"
          aria-label={`${label}. ${t.upload}`} onChange={load} />
      </label>
      <div className="postcard__filename">
        <span title={artwork?.name}>{artwork?.name || t.demo}</span>
        {artwork && <button type="button" className="postcard__remove" aria-label={`${t.remove}. ${label}`} onClick={remove}>×</button>}
      </div>
      {status && <p className="postcard__hint" role="status">{t[status]}</p>}
    </div>
  );
}

function usePostcardAsset(settings, quickLook, attempt) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!settings) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const { buildPostcard } = await import("./postcardModel.js");
        if (!active) return;
        const { glb, usdz } = await buildPostcard(settings, quickLook);
        if (!active) return;
        setResult({
          settings, attempt,
          modelUrl: URL.createObjectURL(glb),
          quickLookUrl: usdz ? URL.createObjectURL(usdz) : null,
        });
      } catch (error) {
        if (!active) return;
        console.error("Could not build the postcard", error);
        setResult({ settings, attempt, error: true });
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [settings, quickLook, attempt]);

  useEffect(() => () => {
    if (result?.modelUrl) URL.revokeObjectURL(result.modelUrl);
    if (result?.quickLookUrl) URL.revokeObjectURL(result.quickLookUrl);
  }, [result]);

  return result;
}

function PostcardViewer({ settings, dimensions, t, locale }) {
  const viewerRef = useRef(null);
  const [quickLook] = useState(supportsQuickLook);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [viewerStatus, setViewerStatus] = useState(null);
  const [webXr, setWebXr] = useState(false);
  const [arStatus, setArStatus] = useState("");
  const asset = usePostcardAsset(settings, quickLook, attempt);
  const modelUrl = asset?.modelUrl;
  const current = asset?.settings === settings && asset?.attempt === attempt;
  const failed = current && (asset?.error || (viewerStatus?.url === modelUrl && viewerStatus?.failed));
  const ready = Boolean(modelUrl && current && viewerStatus?.url === modelUrl && !failed);
  const building = Boolean(settings && !ready && !failed);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!modelUrl) return;
    const onLoad = (event) => {
      if (event.detail.url !== modelUrl) return;
      setViewerStatus({ url: modelUrl });
    };
    const onError = () => setViewerStatus({ url: modelUrl, failed: true });
    const onAr = ({ detail }) => {
      if (detail.status === "failed") setArStatus("arError");
      if (detail.status === "session-started" || detail.status === "not-presenting") setArStatus("");
    };
    viewer.addEventListener("load", onLoad);
    viewer.addEventListener("error", onError);
    viewer.addEventListener("ar-status", onAr);
    const timer = window.setInterval(() => setWebXr(viewer.canActivateAR), 350);
    return () => {
      window.clearInterval(timer);
      viewer.removeEventListener("load", onLoad);
      viewer.removeEventListener("error", onError);
      viewer.removeEventListener("ar-status", onAr);
    };
  }, [modelUrl]);

  function togglePlayback() {
    const viewer = viewerRef.current;
    if (playing) viewer.pause();
    else viewer.play();
    setPlaying(!playing);
  }

  async function placeInAR() {
    setArStatus("");
    if (asset.quickLookUrl) {
      // Quick Look requires an image-only link and a direct user gesture for local files.
      const anchor = document.createElement("a");
      anchor.rel = "ar";
      anchor.href = `${asset.quickLookUrl}#allowsContentScaling=0`;
      anchor.download = "postcard.usdz";
      anchor.hidden = true;
      anchor.append(document.createElement("img"));
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      return;
    }

    setArStatus("arOpening");
    try {
      await viewerRef.current.activateAR();
      setArStatus(status => status === "arOpening" ? "" : status);
    } catch {
      setArStatus("arError");
    }
  }

  const secure = window.isSecureContext;
  const appleError = ready && quickLook && !asset.quickLookUrl;
  const arAvailable = quickLook ? Boolean(asset?.quickLookUrl) : webXr;
  const arMessage = !secure ? "arInsecure" : appleError ? "appleError"
    : arStatus || (arAvailable ? "arHint" : "arUnavailable");
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  return (
    <div className="postcard__preview">
      <div className="postcard__stage" aria-busy={building}>
        <model-viewer ref={viewerRef} src={modelUrl} alt={t.caseTitle}
          camera-controls touch-action="pan-y" camera-orbit="-22deg 46deg auto" field-of-view="34deg"
          environment-image="neutral" shadow-intensity="1.25" shadow-softness="0.8"
          loading="eager" ar ar-modes="webxr" ar-scale="fixed" ar-placement="floor"
          autoplay={playing}>
          <span slot="ar-button" />
          <span slot="progress-bar" />
          <span slot="ar-prompt">{t.arHint}</span>
        </model-viewer>
        {ready && <output className="postcard__measurement">
          {number.format(dimensions.widthMm)} × {number.format(dimensions.heightMm)} {t.mm}<small>{t.folded}</small>
        </output>}
        {building && <p className="postcard__stage-status" role="status">{t.building}</p>}
        {failed && <div className="postcard__stage-status" role="alert">
          <p>{t.error}</p>
          <button type="button" className="postcard__button" onClick={() => setAttempt(value => value + 1)}>{t.retry}</button>
        </div>}
      </div>
      <div className="postcard__toolbar">
        <p className="postcard__hint">{t.gesture}</p>
        <div className="postcard__actions">
          <button className="postcard__button" type="button" onClick={togglePlayback} disabled={!ready}>
            {playing ? t.pause : t.play}
          </button>
          <button className="postcard__button postcard__button--primary" type="button"
            onClick={placeInAR} disabled={!ready || !secure || !arAvailable || arStatus === "arOpening"}>{t.ar}</button>
        </div>
        <p className="postcard__hint" role="status">{t[arMessage]}
          {appleError && <> <button type="button" className="postcard__retry-link" onClick={() => setAttempt(value => value + 1)}>{t.retry}</button></>}
        </p>
      </div>
    </div>
  );
}

export default function PostcardMockup({ locale }) {
  const t = copy[locale];
  const [exterior, setExterior] = useState(null);
  const [interior, setInterior] = useState(null);
  const [foldEdge, setFoldEdge] = useState(null);
  const [mode, setMode] = useState("manual");
  const [knownSide, setKnownSide] = useState("width");
  const [width, setWidth] = useState("148");
  const [height, setHeight] = useState("105");
  const spreadAspect = (exterior || interior)?.aspect;
  const hasRatio = mode === "proportional" && Boolean(spreadAspect);
  const proportionalFold = hasRatio ? getProportionalFold(spreadAspect, foldEdge) : null;
  const incompatibleFold = hasRatio && !proportionalFold;
  const widthDerived = hasRatio && knownSide === "height";
  const heightDerived = hasRatio && knownSide === "width";
  const widthMm = widthDerived ? Number(height) * proportionalFold?.panelAspect : Number(width);
  const heightMm = heightDerived ? Number(width) / proportionalFold?.panelAspect : Number(height);
  const horizontal = proportionalFold?.horizontal ?? isHorizontalFold(widthMm, heightMm, foldEdge);
  const selectedFold = foldEdge ?? (widthMm >= heightMm ? "short" : "long");
  const needsImage = mode === "proportional" && !spreadAspect;
  const sizeValid = validSize(widthMm) && validSize(heightMm);
  const spread = widthMm / heightMm * (horizontal ? 0.5 : 2);
  const mismatched = [exterior, interior].some(art => art && Math.abs(art.aspect / spread - 1) > 0.01);
  const settings = useMemo(() => sizeValid && !needsImage ? { widthMm, heightMm, horizontal, exterior, interior } : null,
    [sizeValid, needsImage, widthMm, heightMm, horizontal, exterior, interior]);

  function changeKnownSide(event) {
    if (hasRatio && sizeValid) {
      setWidth(String(formatSize(widthMm)));
      setHeight(String(formatSize(heightMm)));
    }
    setKnownSide(event.target.value);
  }

  return (
    <section className="postcard mt-10 md:mt-14" aria-labelledby="postcard-title">
      <div className="postcard__heading">
        <h2 id="postcard-title" className="text-2xl font-bold leading-tight tracking-[-0.02em] md:text-4xl">{t.title}</h2>
        <p className="text-body">{t.intro}</p>
      </div>
      <div className="postcard__layout">
        <PostcardViewer settings={settings} dimensions={{ widthMm, heightMm }} t={t} locale={locale} />
        <div className="postcard__options">
          <h3 className="text-xl font-bold tracking-tight">{t.caseTitle}</h3>
          <label className="postcard__field">
            <span>{t.fold}</span>
            <select value={selectedFold} onChange={event => setFoldEdge(event.target.value)}>
              <option value="short">{t.shortEdge}</option>
              <option value="long">{t.longEdge}</option>
            </select>
          </label>
          <fieldset>
            <legend>{t.artwork}</legend>
            <div className="postcard__uploads">
              <ArtworkInput label={t.outside} hint={horizontal ? t.outsideHorizontal : t.outsideHint} artwork={exterior} onChange={setExterior} t={t} />
              <ArtworkInput label={t.inside} hint={horizontal ? t.insideHorizontal : t.insideHint} artwork={interior} onChange={setInterior} t={t} />
            </div>
          </fieldset>
          <fieldset className="postcard__sizes">
            <legend>{t.size}</legend>
            <div className="postcard__mode">
              <label>
                <input type="radio" name="postcard-size-mode" checked={mode === "manual"} onChange={() => {
                  if (widthDerived && sizeValid) setWidth(String(formatSize(widthMm)));
                  if (heightDerived && sizeValid) setHeight(String(formatSize(heightMm)));
                  setMode("manual");
                }} />
                {t.manual}
              </label>
              <label>
                <input type="radio" name="postcard-size-mode" checked={mode === "proportional"} onChange={() => setMode("proportional")} />
                {t.proportional}
              </label>
            </div>
            {mode === "proportional" && <label className="postcard__field">
              <span>{t.enter}</span>
              <select value={knownSide} onChange={changeKnownSide}>
                <option value="width">{t.width}</option>
                <option value="height">{t.height}</option>
              </select>
            </label>}
            <div className="postcard__dimensions">
              <label className="postcard__field">
                <span>{t.width}</span>
                <input type="number" inputMode="decimal" min={MIN_SIZE} max={MAX_SIZE} step="any"
                  value={widthDerived ? (incompatibleFold ? "" : formatSize(widthMm)) : width} readOnly={widthDerived} onChange={event => setWidth(event.target.value)} />
              </label>
              <label className="postcard__field">
                <span>{t.height}</span>
                <input type="number" inputMode="decimal" min={MIN_SIZE} max={MAX_SIZE} step="any"
                  value={heightDerived ? (incompatibleFold ? "" : formatSize(heightMm)) : height} readOnly={heightDerived} onChange={event => setHeight(event.target.value)} />
              </label>
            </div>
            {mode === "proportional" && <p className="postcard__hint">{needsImage ? t.needImage : t.ratioSource}</p>}
            {(incompatibleFold || !sizeValid) && <p className="postcard__hint postcard__notice" role="status">
              {incompatibleFold ? t.incompatibleFold : t.invalidSize}
            </p>}
            {mismatched && settings && <p className="postcard__hint" role="status">{t.mismatched}</p>}
          </fieldset>
          <p className="postcard__hint">{t.privacy}</p>
        </div>
      </div>
    </section>
  );
}
