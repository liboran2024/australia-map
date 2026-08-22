import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { getCityById } from "../data/cities";
import { categories, Category } from "../data/categories";
import CategoryNav from "../components/VR/CategoryNav";
import ThreePanorama from "../components/VR/ThreePanorama";
import DraggablePanel from "../components/common/DraggablePanel";

export default function CityDetailPage() {
  const { cityId } = useParams<{ cityId: string }>();
  const navigate = useNavigate();
  const city = cityId ? getCityById(cityId) : undefined;
  
  const [activeCategory, setActiveCategory] = useState<Category['id']>('agriculture');
  const [currentPanoramaIndex, setCurrentPanoramaIndex] = useState(0);

  if (!city) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-800/95 backdrop-blur-sm rounded-xl p-8 border border-slate-700 shadow-2xl"
          >
            <div className="text-6xl mb-4">🌍</div>
            <h2 className="text-2xl font-bold text-white mb-4">城市未找到</h2>
            <motion.button
              onClick={() => navigate('/')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-6 py-3 bg-interactive hover:bg-interactive-hover text-white rounded-lg transition-all shadow-lg"
            >
              返回主地图
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }
  
  const panoramas = city.categories[activeCategory];
  const currentPanorama = panoramas[currentPanoramaIndex];
  
  const handleCategoryChange = (categoryId: Category['id']) => {
    setActiveCategory(categoryId);
    setCurrentPanoramaIndex(0);
  };
  
  const handleBack = () => {
    navigate('/');
  };
  
  return (
    <div className="w-full h-full flex flex-col bg-slate-900">
      {/* Header */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="h-16 bg-gradient-to-r from-ocean to-slate-800 flex items-center px-6 shadow-lg z-50"
      >
        <motion.button
          onClick={handleBack}
          whileHover={{ x: -4 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>返回</span>
        </motion.button>
        
        <div className="ml-6">
          <h1 className="font-display font-bold text-xl text-white">
            {city.nameCn}
          </h1>
          <p className="text-xs text-slate-300">{city.coordinates}</p>
        </div>
        
        {/* City Flag/Icon */}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-2xl">📍</span>
          <span className="text-sm text-slate-400">{city.name}</span>
        </div>
      </motion.header>
      
      {/* Category Navigation */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <CategoryNav
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
        />
      </motion.div>
      
      {/* Panorama Viewer - Three.js 球体内表面全景 */}
      <div className="flex-1 relative">
        {currentPanorama ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeCategory}-${currentPanoramaIndex}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="w-full h-full"
            >
              <ThreePanorama
                imageUrl={currentPanorama.imageUrl}
                titleCn={currentPanorama.titleCn}
                descriptionCn={currentPanorama.descriptionCn}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-800">
            <div className="text-6xl mb-4">📷</div>
            <p>暂无{ categories.find(c => c.id === activeCategory)?.nameCn }相关内容</p>
          </div>
        )}
        
        {/* Panorama Navigation */}
        {panoramas.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-800/95 backdrop-blur-md px-6 py-3 rounded-full shadow-xl border border-slate-700"
          >
            <motion.button
              onClick={() => setCurrentPanoramaIndex(Math.max(0, currentPanoramaIndex - 1))}
              disabled={currentPanoramaIndex === 0}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </motion.button>
            
            <div className="flex items-center gap-2">
              {panoramas.map((_: any, index: number) => (
                <button
                  key={index}
                  onClick={() => setCurrentPanoramaIndex(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentPanoramaIndex 
                      ? 'bg-interactive w-6' 
                      : 'bg-slate-500 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
            
            <motion.button
              onClick={() => setCurrentPanoramaIndex(Math.min(panoramas.length - 1, currentPanoramaIndex + 1))}
              disabled={currentPanoramaIndex === panoramas.length - 1}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </motion.button>
          </motion.div>
        )}
      </div>
      
      {/* Info Panel - Draggable */}
      {currentPanorama && (
        <DraggablePanel title={currentPanorama.titleCn}>
          <p className="text-sm text-slate-300 leading-relaxed">
            {currentPanorama.descriptionCn}
          </p>
          <div className="mt-4 pt-3 border-t border-slate-700">
            <p className="text-xs text-slate-500">
              当前分类: {categories.find(c => c.id === activeCategory)?.nameCn}
            </p>
          </div>
        </DraggablePanel>
      )}
    </div>
  );
}