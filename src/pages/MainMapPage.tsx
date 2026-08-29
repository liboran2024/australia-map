import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AustraliaMap from "../features/map/AustraliaMap";
import { loadElevationDataset } from "../data/elevation";

export default function MainMapPage() {
  const navigate = useNavigate();
  useEffect(()=>{
    const schedule=window.setTimeout(()=>{void loadElevationDataset();},1200);
    return ()=>window.clearTimeout(schedule);
  },[]);
  return <AustraliaMap onOpenProfile={() => navigate("/profile")} onOpenFieldSite={(siteId) => navigate(`/field/${siteId}`)} />;
}
