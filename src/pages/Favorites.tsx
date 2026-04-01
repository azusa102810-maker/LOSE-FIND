import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { Item, UserProfile } from '../types';
import ItemCard from '../components/ItemCard';
import { Heart, Loader2, Search } from 'lucide-react';
import { motion } from 'motion/react';

interface FavoritesProps {
  user: UserProfile;
}

export default function Favorites({ user }: FavoritesProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'favorites'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const favoriteItemIds = snapshot.docs.map(doc => doc.data().itemId);
      
      if (favoriteItemIds.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }

      // Fetch the actual items
      const itemPromises = favoriteItemIds.map(async (id) => {
        const itemDoc = await getDoc(doc(db, 'items', id));
        if (itemDoc.exists()) {
          return { id: itemDoc.id, ...itemDoc.data() } as Item;
        }
        return null;
      });

      const results = await Promise.all(itemPromises);
      setItems(results.filter((item): item is Item => item !== null));
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center">
          <Heart className="w-6 h-6 text-pink-600 fill-pink-600" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">我的收藏</h1>
          <p className="text-slate-500 font-medium">您感兴趣的所有帖子都在这里</p>
        </div>
      </div>

      {items.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white border border-dashed border-slate-200 rounded-3xl p-20 text-center space-y-4"
        >
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-10 h-10 text-slate-300" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-slate-900">暂无收藏</h3>
            <p className="text-slate-500">快去首页看看有没有感兴趣的内容吧</p>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
