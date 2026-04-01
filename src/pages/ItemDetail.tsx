import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Item, Comment, UserProfile } from '../types';
import { MapPin, Clock, Tag, User, MessageCircle, Send, Loader2, ChevronLeft, Trash2, CheckCircle, AlertCircle, Heart } from 'lucide-react';
import { formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ItemDetailProps {
  user: UserProfile | null;
}

export default function ItemDetail({ user }: ItemDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Item | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchItem = async () => {
      const docRef = doc(db, 'items', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setItem({ id: docSnap.id, ...docSnap.data() } as Item);
      } else {
        navigate('/');
      }
      setLoading(false);
    };

    fetchItem();

    const commentsQuery = query(
      collection(db, 'items', id, 'comments'),
      orderBy('createdAt', 'desc')
    );

    const unsubComments = onSnapshot(commentsQuery, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
    });

    return () => unsubComments();
  }, [id, navigate]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !commentText.trim()) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'items', id, 'comments'), {
        itemId: id,
        userId: user.uid,
        userName: user.displayName,
        content: commentText.trim(),
        createdAt: new Date().toISOString()
      });
      setCommentText('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!item || !user || (user.role !== 'admin' && user.uid !== item.publisherId)) return;
    if (!confirm('确定要删除这条信息吗？')) return;

    try {
      await deleteDoc(doc(db, 'items', item.id));
      navigate('/');
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const handleResolveItem = async () => {
    if (!item || !user || (user.role !== 'admin' && user.uid !== item.publisherId)) return;
    
    try {
      await updateDoc(doc(db, 'items', item.id), { status: 'resolved' });
      setItem(prev => prev ? { ...prev, status: 'resolved' } : null);
    } catch (error) {
      console.error('Error resolving item:', error);
    }
  };

  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  useEffect(() => {
    if (!id || !auth.currentUser) return;

    const q = query(
      collection(db, 'favorites'),
      where('userId', '==', auth.currentUser.uid),
      where('itemId', '==', id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setIsFavorite(!snapshot.empty);
    });

    return () => unsubscribe();
  }, [id]);

  const toggleFavorite = async () => {
    if (!auth.currentUser || !id) return;
    setFavLoading(true);
    try {
      if (isFavorite) {
        const q = query(
          collection(db, 'favorites'),
          where('userId', '==', auth.currentUser.uid),
          where('itemId', '==', id)
        );
        const snapshot = await getDocs(q);
        const deletePromises = snapshot.docs.map(d => deleteDoc(d.ref));
        await Promise.all(deletePromises);
      } else {
        await addDoc(collection(db, 'favorites'), {
          userId: auth.currentUser.uid,
          itemId: id,
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setFavLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-slate-500 font-medium">加载中...</p>
      </div>
    );
  }

  if (!item) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-500 hover:text-blue-600 font-bold text-sm transition-colors group"
      >
        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        返回
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Image */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm aspect-square relative">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-50">
              <Tag className="w-20 h-20 opacity-20" />
            </div>
          )}
          <div className={cn(
            "absolute top-4 left-4 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider shadow-lg",
            item.type === 'lost' ? "bg-red-500 text-white" : "bg-green-500 text-white"
          )}>
            {item.type === 'lost' ? '寻物启事' : '失物招领'}
          </div>
          {item.status === 'resolved' && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div className="bg-white/90 text-slate-900 px-6 py-2 rounded-full text-lg font-black shadow-2xl flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                已找回 / 已归还
              </div>
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider">
                {item.category}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                发布于 {formatDate(item.createdAt)}
              </span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {item.title}
            </h1>
          </div>

          <div className="space-y-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 text-sm text-slate-600">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">地点</p>
                <p className="font-bold text-slate-800">{item.location}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm text-slate-600">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">时间</p>
                <p className="font-bold text-slate-800">{formatDate(item.time)}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm text-slate-600">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">发布人</p>
                <p className="font-bold text-slate-800">{item.publisherName}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={toggleFavorite}
              disabled={favLoading || !auth.currentUser}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-blue-100 disabled:opacity-50",
                isFavorite 
                  ? "bg-pink-50 text-pink-600 border border-pink-100 hover:bg-pink-100" 
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              )}
            >
              <Heart className={cn("w-5 h-5", isFavorite && "fill-pink-600")} />
              {isFavorite ? '已收藏' : '收藏'}
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">详细描述</h3>
            <p className="text-slate-700 leading-relaxed bg-white p-6 rounded-3xl border border-slate-200 shadow-sm whitespace-pre-wrap">
              {item.description}
            </p>
          </div>

          {/* Actions */}
          {(user?.role === 'admin' || user?.uid === item.publisherId) && (
            <div className="flex gap-4 pt-4">
              {item.status !== 'resolved' && (
                <button
                  onClick={handleResolveItem}
                  className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition-all shadow-lg shadow-green-100"
                >
                  <CheckCircle className="w-5 h-5" />
                  标记为已找回
                </button>
              )}
              <button
                onClick={handleDeleteItem}
                className="bg-red-50 text-red-600 px-6 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 transition-all"
              >
                <Trash2 className="w-5 h-5" />
                删除
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Comments Section */}
      <div className="space-y-6 pt-8 border-t border-slate-200">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-slate-900">留言互动 ({comments.length})</h2>
        </div>

        {user ? (
          <form onSubmit={handleAddComment} className="relative">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="我有线索，想留言联系..."
              rows={3}
              className="w-full px-6 py-4 bg-white border border-slate-200 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none pr-16 shadow-sm"
            />
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="absolute right-4 bottom-4 p-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </form>
        ) : (
          <div className="bg-slate-100 rounded-3xl p-8 text-center space-y-4">
            <p className="text-slate-500 font-medium">登录后即可留言互动</p>
            <Link
              to="/login"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              立即登录
            </Link>
          </div>
        )}

        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {comments.map((comment, index) => (
              <motion.div
                key={comment.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex gap-4 items-start"
              >
                <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center shrink-0 text-blue-600 font-bold text-sm">
                  {comment.userName.charAt(0)}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 text-sm">{comment.userName}</h4>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {comment.content}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {comments.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <p className="text-sm font-medium italic">暂无留言，快来提供线索吧~</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
