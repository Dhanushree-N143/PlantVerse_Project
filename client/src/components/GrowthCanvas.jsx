import { useEffect, useRef, useState } from "react";

/* HTML5 Canvas growth simulator — redraws stem and leaves as the slider moves. */
export default function GrowthCanvas({ color }) {
  const canvasRef = useRef(null);
  const [weeks, setWeeks] = useState(0);
  const growth = Math.min(weeks / 12, 1);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f4faef");
    grad.addColorStop(1, "#eaf3e4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c8b088";
    ctx.fillRect(0, h - 22, w, 22);

    const stemHeight = 30 + growth * (h - 90);
    const baseX = w / 2, baseY = h - 22;

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX, baseY - stemHeight);
    ctx.stroke();

    const leafPairs = Math.max(1, Math.round(growth * 6));
    for (let i = 0; i < leafPairs; i++) {
      const t = (i + 1) / (leafPairs + 0.4);
      const y = baseY - stemHeight * t;
      const size = 14 + growth * 22;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.55 + 0.4 * (i / leafPairs);
      ctx.beginPath();
      ctx.ellipse(baseX - size, y, size, size * 0.55, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(baseX + size, y, size, size * 0.55, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [growth, color]);

  return (
    <div className="canvas-panel">
      <h2 style={{ marginBottom: ".9rem" }}>
        Growth Simulator <span style={{ fontWeight: 400, fontSize: ".9rem", color: "#5c6a54" }}>(HTML5 Canvas)</span>
      </h2>
      <div className="canvas-row">
        <canvas ref={canvasRef} width="360" height="240" />
        <div className="canvas-controls">
          <label htmlFor="growthSlider">Drag to simulate weeks of growth</label>
          <input type="range" id="growthSlider" min="0" max="12" step="1" value={weeks}
                 onChange={(e) => setWeeks(Number(e.target.value))} />
          <span>Week {weeks} — {Math.round(growth * 100)}% mature</span>
          <p style={{ fontSize: ".82rem", color: "#5c6a54" }}>
            Canvas redraws the stem and leaves live as you move the slider — a lightweight preview of how this plant fills out over 12 weeks.
          </p>
        </div>
      </div>
    </div>
  );
}
