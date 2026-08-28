import { useNavigate } from "react-router-dom";
import AustraliaMap from "../features/map/AustraliaMap";

export default function MainMapPage() {
  const navigate = useNavigate();
  return <AustraliaMap onOpenProfile={() => navigate("/profile")} onOpenCanberra={() => navigate("/canberra")} />;
}
