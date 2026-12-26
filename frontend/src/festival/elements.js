/* Godavari Basket • Optional decorations. Load once as a deferred script.
Use scene="cart" beside a cart heading and call its celebrate() after a successful cart update.
Place scene="checkout" inside a summary, outside payment controls. Listen for gb-diya on the component to show event.detail.wish when event.detail.lit is true.
Remove the elements to disable. Set the still attribute to suppress animation.
*/
(() => {
  if (customElements.get("gb-sankranthi")) return;
  class Festive extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" }),
        mode = this.getAttribute("scene");
      const style = document.createElement("style");
      style.textContent = `
 :host{display:inline-block;vertical-align:middle;position:relative;width:76px;height:76px;isolation:isolate;pointer-events:none;flex-shrink:0}
 *{box-sizing:border-box}
 button{border:none;font:inherit;background:none;padding:0;position:relative;width:100%;height:100%;cursor:pointer;pointer-events:auto;touch-action:manipulation;outline-offset:3px}
 svg,img{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}
 .petal{position:absolute;top:50%;left:50%;border-radius:90% 10% 90% 15%;background:linear-gradient(30deg,#dd5803,#ffc13a);width:11px;height:6px;pointer-events:none}
 .flame{opacity:0;transform-origin:50px 56px}.lit .flame{opacity:1;animation:flicker 1.5s infinite alternate ease-in-out;filter:drop-shadow(0 0 6px orange)}
 @keyframes flicker{to{transform:skewX(5deg) scaleY(.91)}}
 :host([still]) *{animation:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
 `;
      root.append(style);
      const btn = document.createElement("button");
      btn.type = "button";
      root.append(btn);
      const label = (t) => {
        btn.title = t;
        btn.setAttribute("aria-label", t);
      };
      if (mode === "cart") {
        label("Bloom the Sankranthi muggu");
        btn.innerHTML =
          '<svg viewBox="-58 -58 116 116">' +
          Array.from(
            { length: 12 },
            (_, i) =>
              '<g transform="rotate(' +
              i * 30 +
              ')"><path d="M0 -6Q-16 -32 0 -45Q16 -32 0 -6Z" fill="' +
              (i % 2 ? "#ffc451" : "#ea7437") +
              '" stroke="#fff4da" stroke-width="2"/><path d="M0 -16L0 -37" stroke="white" stroke-width="2"/><circle cy="-50" r="2.5" fill="#a87221"/></g>',
          ).join("") +
          '<circle r="16" fill="#12725a" stroke="#fff8d4" stroke-width="3"/><circle r="8" fill="#ffcc45"/></svg>';
      } else {
        label("Light the festive diya");
        btn.setAttribute("aria-pressed", "false");
        btn.innerHTML =
          '<svg viewBox="0 0 100 100"><defs><linearGradient id="metal" x2="0" y2="1"><stop stop-color="#ebad33"/><stop offset=".5" stop-color="#91431c"/><stop offset="1" stop-color="#fac552"/></linearGradient></defs><ellipse cx="50" cy="87" rx="38" ry="5" fill="#83632f22"/><path fill="url(#metal)" d="M43 70L39 80L24 85Q50 91 76 85L61 80L57 70Z M6 51Q50 43 94 51Q86 79 50 79Q14 79 6 51"/><ellipse cx="50" cy="51" rx="41" ry="6" fill="#74331b" stroke="#f4bc57" stroke-width="3"/><path d="M53 53L47 42" stroke="#ead197" stroke-width="5"/><g class="flame"><path d="M50 51Q27 49 52 5C48 24 75 45 50 51" fill="#ff8c13"/><path d="M50 50Q39 48 49 28Q65 48 50 50" fill="#fff4a1"/></g></svg>';
      }
      this.celebrate = () => {
        const still =
          this.hasAttribute("still") ||
          matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (mode === "checkout") {
          const lit = btn.classList.toggle("lit");
          btn.setAttribute("aria-pressed", lit);
          this.dispatchEvent(
            new CustomEvent("gb-diya", {
              detail: { lit, wish: "సంక్రాంతి శుభాకాంక్షలు!" },
            }),
          );
          label(lit ? "Extinguish the festive diya" : "Light the festive diya");
          return;
        }
        if (still) {
          btn.style.filter = btn.style.filter ? "" : "hue-rotate(60deg)";
          return;
        }
        if (btn.getAnimations().length) return;
        btn.animate(
          [
                { transform: "scale(.74)" },
                { transform: "rotate(165deg) scale(1.12)" },
                { transform: "rotate(180deg) scale(1)" },
              ],
          { duration: 840, easing: "ease-in-out" },
        );
        for (let j = 0; j < 14; j++) {
          const p = document.createElement("i");
          p.className = "petal";
          root.append(p);
          const a = (j * Math.PI) / 7,
            r = 44 + Math.random() * 55;
          const anim = p.animate(
            [
              { opacity: 0 },
              {
                opacity: 1,
                offset: 0.2,
                transform:
                  "translate(" +
                  Math.cos(a) * r * 0.6 +
                  "px," +
                  Math.sin(a) * r * 0.6 +
                  "px) rotate(60deg)",
              },
              {
                opacity: 0,
                transform:
                  "translate(" +
                  Math.cos(a) * r +
                  "px," +
                  (Math.sin(a) * r + 48) +
                  "px) rotate(370deg)",
              },
            ],
            { duration: 850 + Math.random() * 540, easing: "ease-out" },
          );
          anim.onfinish = () => p.remove();
        }
      };
      btn.onclick = (e) => {
        e.stopPropagation();
        this.celebrate();
      };
    }
  }
  customElements.define("gb-sankranthi", Festive);
})();
