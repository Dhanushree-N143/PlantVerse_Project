import { useState } from "react";
import { PlantSVG } from "./Icons.jsx";

export default function PlantImage({ plant, alt }) {
  const [failed, setFailed] = useState(false);
  if (!plant.img || failed) return <PlantSVG color={plant.color} />;
  return <img src={plant.img} alt={alt ?? `${plant.name} in a pot`} loading="lazy" onError={() => setFailed(true)} />;
}
