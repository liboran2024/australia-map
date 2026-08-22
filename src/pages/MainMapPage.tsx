import { useNavigate } from "react-router-dom";
import LeafletMap from "../components/Map/LeafletMap";

export default function MainMapPage() {
  const navigate = useNavigate();

  return (
    <LeafletMap onTropicClick={() => navigate("/profile")} />
  );
}
