import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, ItemType, ItemStatus, Category } from '../types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Camera, MapPin, Clock, Tag, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const itemSchema = z.object({
  title: z.string().min(2, '标题至少2个字符').max(50, '标题最多50个字符'),
  description: z.string().min(5, '描述至少5个字符').max(1000, '描述最多1000个字符'),
  type: z.enum(['lost', 'found']),
  category: z.string().min(1, '请选择分类'),
  location: z.string().min(2, '请输入地点'),
  time: z.string().min(1, '请选择时间'),
});

type ItemFormData = z.infer<typeof itemSchema>;

interface PostItemProps {
  user: UserProfile;
}

export default function PostItem({ user }: PostItemProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [categories, setCategories] = useState<string[]>(['电子产品', '书籍资料', '生活用品', '证件卡片', '衣物鞋帽', '其他']);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const q = query(collection(db, 'categories'), orderBy('name', 'asc'));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          setCategories(snapshot.docs.map(doc => doc.data().name));
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    fetchCategories();
  }, []);

  const { register, handleSubmit, formState: { errors }, watch } = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      type: 'lost',
      category: categories[0]
    }
  });

  const selectedType = watch('type');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert('图片大小不能超过 1MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: ItemFormData) => {
    setLoading(true);
    try {
      const newItem = {
        ...data,
        imageUrl: imagePreview || '',
        status: 'pending' as ItemStatus,
        publisherId: user.uid,
        publisherName: user.displayName,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'items'), newItem);
      setSuccess(true);
      setTimeout(() => navigate('/'), 2000);
    } catch (error) {
      console.error('Error posting item:', error);
      alert('发布失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600"
        >
          <CheckCircle className="w-12 h-12" />
        </motion.div>
        <h2 className="text-2xl font-bold text-slate-900">发布成功！</h2>
        <p className="text-slate-500">您的信息已提交，管理员审核后将公开展示。</p>
        <p className="text-sm text-slate-400">正在返回首页...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">发布新信息</h1>
        <p className="text-slate-500 font-medium">请详细填写物品信息，以便更快找回或归还</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-6">
          {/* Type Selection */}
          <div className="grid grid-cols-2 gap-4 p-1 bg-slate-100 rounded-2xl">
            <label className={cn(
              "flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer transition-all font-bold text-sm",
              selectedType === 'lost' ? "bg-white text-red-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}>
              <input type="radio" value="lost" {...register('type')} className="hidden" />
              <AlertCircle className="w-4 h-4" />
              寻物启事
            </label>
            <label className={cn(
              "flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer transition-all font-bold text-sm",
              selectedType === 'found' ? "bg-white text-green-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}>
              <input type="radio" value="found" {...register('type')} className="hidden" />
              <CheckCircle className="w-4 h-4" />
              失物招领
            </label>
          </div>

          {/* Image Upload */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-700">物品图片</label>
            <div className="flex items-center gap-6">
              <div
                className={cn(
                  "w-40 h-40 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center bg-slate-50 overflow-hidden group hover:border-blue-400 transition-colors cursor-pointer relative",
                  imagePreview && "border-none"
                )}
                onClick={() => document.getElementById('image-upload')?.click()}
              >
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                      更换图片
                    </div>
                  </>
                ) : (
                  <>
                    <Camera className="w-8 h-8 text-slate-300 mb-2 group-hover:text-blue-400 transition-colors" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">点击上传</span>
                  </>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <p className="text-xs text-slate-500 leading-relaxed">
                  支持 JPG, PNG 格式，大小不超过 1MB。<br />
                  清晰的图片能显著提高找回概率。
                </p>
                <input
                  type="file"
                  id="image-upload"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">物品名称</label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  {...register('title')}
                  placeholder="例如：蓝色华为手机"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              {errors.title && <p className="text-xs text-red-500 font-medium">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">物品分类</label>
              <select
                {...register('category')}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              {errors.category && <p className="text-xs text-red-500 font-medium">{errors.category.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">发生地点</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  {...register('location')}
                  placeholder="例如：图书馆三楼阅览室"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              {errors.location && <p className="text-xs text-red-500 font-medium">{errors.location.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">发生时间</label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="datetime-local"
                  {...register('time')}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              {errors.time && <p className="text-xs text-red-500 font-medium">{errors.time.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-700">详细描述</label>
            <textarea
              {...register('description')}
              rows={4}
              placeholder="请描述物品的特征，如颜色、品牌、型号、破损情况等..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
            />
            {errors.description && <p className="text-xs text-red-500 font-medium">{errors.description.message}</p>}
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 py-4 rounded-2xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-[2] py-4 rounded-2xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                正在提交...
              </>
            ) : (
              '立即发布'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
