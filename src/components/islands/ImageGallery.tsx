import { useState } from 'react';
import { X } from 'lucide-react';
import photo1 from '@/assets/001.png';
import photo2 from '@/assets/002.png';
import photo3 from '@/assets/003.png';

const images = [photo1, photo2, photo3];

const ImageGallery = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  return (
    <>
      <div className="flex justify-center gap-4 mb-8">
        {images.map((img, index) => (
          <img
            key={index}
            src={img.src}
            alt=""
            className="w-1/4 max-w-[200px] rounded-2xl shadow-card cursor-pointer hover:scale-105 transition-transform"
            onClick={() => setSelectedImage(img.src)}
          />
        ))}
      </div>

      {/* Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            onClick={() => setSelectedImage(null)}
          >
            <X className="h-8 w-8" />
          </button>
          <img
            src={selectedImage}
            alt=""
            className="max-w-full max-h-[90vh] rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};

export default ImageGallery;
