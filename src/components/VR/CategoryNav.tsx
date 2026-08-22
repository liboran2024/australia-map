import { motion } from "framer-motion";
import { Category } from "../../data/categories";

interface CategoryNavProps {
  categories: Category[];
  activeCategory: Category['id'];
  onCategoryChange: (categoryId: Category['id']) => void;
}

export default function CategoryNav({ categories, activeCategory, onCategoryChange }: CategoryNavProps) {
  return (
    <div className="bg-gradient-to-r from-slate-800/95 to-slate-900/95 border-b border-slate-700/50 px-6 py-4">
      <div className="flex items-center justify-center gap-4">
        {categories.map((category) => (
          <motion.button
            key={category.id}
            onClick={() => onCategoryChange(category.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`relative px-8 py-3 rounded-xl font-medium text-sm transition-all duration-300 ${
              activeCategory === category.id
                ? 'text-white shadow-lg shadow-slate-900/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/30'
            }`}
            style={{
              backgroundColor: activeCategory === category.id ? category.color : 'transparent',
              border: `2px solid ${activeCategory === category.id ? category.color : 'transparent'}`
            }}
          >
            <span className="mr-2 text-lg">{category.icon}</span>
            <span>{category.nameCn}</span>
            
            {activeCategory === category.id && (
              <motion.div
                layoutId="activeCategory"
                className="absolute inset-0 rounded-xl -z-10"
                style={{ backgroundColor: category.color }}
                transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
              />
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}