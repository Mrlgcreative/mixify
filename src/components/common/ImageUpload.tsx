import { useRef, useState } from 'react';
import { Camera, Loader2, Upload } from 'lucide-react';
import { api } from '../../api/musicApi';
import { useToast } from './Toast';
import { t } from '../../i18n';

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  folder?: string;
  shape?: 'square' | 'circle';
  className?: string;
  label?: string;
  size?: number;
}

export function ImageUpload({
  value,
  onChange,
  folder = 'images',
  shape = 'square',
  className = '',
  label = t('Téléverser une image'),
  size = 128,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error(t('Seules les images sont acceptées.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('Fichier trop volumineux (5 Mo maximum).'));
      return;
    }
    setUploading(true);
    try {
      const url = await api.uploadImage(file, folder);
      onChange(url);
      toast.success(t('Image téléversée.'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('Échec du téléversement'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={`group relative flex items-center justify-center overflow-hidden bg-elevated text-text transition hover:brightness-110 ${
          shape === 'circle' ? 'rounded-full' : 'rounded-card'
        }`}
        style={{ width: size, height: size }}
        aria-label={label}
      >
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 text-muted">
            <Camera size={22} />
            <span className="text-[13px] font-bold">{t('Ajouter')}</span>
          </div>
        )}
        <div
          className={`absolute inset-0 flex items-center justify-center bg-black/60 text-white transition ${
            uploading ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        >
          {uploading ? (
            <Loader2 size={24} className="animate-spin" />
          ) : (
            <Upload size={24} />
          )}
        </div>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
