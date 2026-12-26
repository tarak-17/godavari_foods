import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { base, quiet, fly } from "./art";
import { mountActor } from "./actors";
import { preload, travel } from "./travel";
import { mountWagon } from "./wagon";
import { startRoll, petals } from "./board";
import "./elements";
import "./effects.css";

const available = import.meta.env.VITE_SANKRANTHI !== "false";
const storageKey = "godavari:sankranthi";
import { Festival, useFestival } from "./context";
export function FestivalProvider({ children }) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return available && localStorage.getItem(storageKey) !== "off";
    } catch {
      return available;
    }
  });
  const [sale, setSale] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const film = useRef(),
    cancel = useRef();
  useEffect(
    () => () => {
      cancel.current?.();
      cancel.current = null;
    },
    [location.key, enabled],
  );
  useEffect(() => {
    if (sale && location.pathname === "/orders/" + sale.id)
      return () => setSale((current) => (current === sale ? null : current));
  }, [location.pathname, sale]);
  function toggle() {
    try {
      localStorage.setItem(storageKey, enabled ? "off" : "on");
    } catch {
      /* storage may be disabled */
    }
    setEnabled(!enabled);
    setSale(null);
  }
  function enterCart(event, photos) {
    if (
      !enabled ||
      quiet() ||
      location.pathname === "/cart" ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    const go = () => navigate("/cart");
    try {
      preload();
      cancel.current = travel(film.current, photos, go);
    } catch {
      film.current?.close();
      go();
    }
  }
  // Only called from a successful COD create or a verified online payment.
  function celebrate(order, cod) {
    if (
      !enabled ||
      quiet() ||
      !order?.id ||
      order.status !== "CONFIRMED" ||
      !Number.isFinite(Number(order.totalAmount))
    )
      return;
    setSale({ id: order.id, amount: Number(order.totalAmount), cod });
  }
  function added(image, box) {
    if (enabled)
      try {
        fly(image, box);
      } catch {
        /* A visual effect must never turn a successful add into an error. */
      }
  }
  return (
    <Festival.Provider value={{ enabled, toggle, enterCart, celebrate, added }}>
      {children}
      {enabled && (
        <dialog id="sf-journey" ref={film} aria-label="Bullock cart journey">
          <canvas aria-hidden="true" />
          <div className="jtitle">
            GODAVARI FOODS<div>To your cart</div>
          </div>
          <button type="button">Skip →</button>
          <i />
        </dialog>
      )}
      {enabled && sale && location.pathname === "/orders/" + sale.id && (
        <Celebration sale={sale} close={() => setSale(null)} />
      )}
    </Festival.Provider>
  );
}
function Celebration({ sale, close }) {
  const dialog = useRef(),
    board = useRef(),
    [result, setResult] = useState(null);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal.showModal || !Element.prototype.animate) return;
    modal.showModal();
    const cleanup = startRoll(board.current, sale.amount, sale.id, setResult);
    return () => {
      cleanup();
      modal.close();
    };
  }, [sale]);
  useEffect(() => {
    if (result) petals(dialog.current);
  }, [result]);
  return (
    <dialog
      className="sf-result"
      ref={dialog}
      onCancel={close}
      aria-label="Sankranthi order celebration"
    >
      <p className="sf-caption">
        ORDER #{sale.id} · {sale.cod ? "CASH ON DELIVERY" : "PAYMENT VERIFIED"}
      </p>
      <h2>Order confirmed!</h2>
      <p>
        {sale.cod ? "Due on delivery" : "Paid"} · ₹
        {sale.amount.toLocaleString("en-IN")}
      </p>
      <div className="sf-board" ref={board} />
      {result && (
        <div className="sf-win">
          <span>✓</span>
          <p lang="te">సంక్రాంతి శుభాకాంక్షలు!</p>
          <p>Three matches on {result} · Happy Sankranthi!</p>
        </div>
      )}
      <button type="button" onClick={close}>
        {result ? "View order" : "Skip animation"}
      </button>
    </dialog>
  );
}
export function Switch() {
  const { enabled, toggle } = useFestival();
  return available ? (
    <button
      type="button"
      className="sf-switch"
      title="Sankranthi effects"
      aria-label="Sankranthi effects"
      aria-pressed={enabled}
      onClick={toggle}
    >
      {enabled ? "Ⅱ" : "▶"}
    </button>
  ) : null;
}
const emptyPhotos = [];
export function Wagon({ photos = emptyPhotos }) {
  const canvas = useRef(null);
  useEffect(() => mountWagon(canvas.current, photos), [photos]);
  return (
    <canvas ref={canvas} className="sf-wagon" aria-hidden="true" />
  );
}
export function Actor({ kind }) {
  const { enabled } = useFestival(),
    ref = useRef();
  useEffect(() => {
    if (enabled) return mountActor(ref.current, kind);
  }, [enabled, kind]);
  return enabled ? (
    <button type="button" ref={ref} className={"sf-actor sf-" + kind} />
  ) : null;
}
export function Ornament({ scene }) {
  const { enabled } = useFestival();
  const ref = useRef(null);
  const [wish, setWish] = useState("");
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    if (scene !== "checkout") return;
    const onLight = (e) => setWish(e.detail.lit ? e.detail.wish : "");
    el.addEventListener("gb-diya", onLight);
    return () => el.removeEventListener("gb-diya", onLight);
  }, [enabled, scene]);
  return enabled ? (
    <>
      <gb-sankranthi ref={ref} scene={scene} />
      {scene === "checkout" && wish && (
        <span className="sf-wish" role="status" lang="te">
          {wish}
        </span>
      )}
    </>
  ) : null;
}
export function Hero({ children }) {
  const { enabled } = useFestival();
  if (!enabled) return children;
  return (
    <div className="sf-hero">
      <img
        src={base + "hero.webp"}
        alt="Harvest hamper with traditional Godavari sweets and a Pongal pot"
      />
    </div>
  );
}
