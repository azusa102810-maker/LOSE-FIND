import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, addDoc, getDocs, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Item, Announcement, UserProfile, Category } from '../types';
import { ShieldCheck, CheckCircle, Trash2, Megaphone, Users, LayoutDashboard, Loader2, AlertCircle, BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { formatDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

interface AdminProps {
  user: UserProfile;
}

export default function Admin({ user }: AdminProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'items' | 'users' | 'announcements' | 'categories'>('dashboard');
  const [items, setItems] = useState<Item[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annExpiry, setAnnExpiry] = useState('');
  const [submittingAnn, setSubmittingAnn] = useState(false);

  // Category state
  const [newCatName, setNewCatName] = useState('');
  const [submittingCat, setSubmittingCat] = useState(false);

  useEffect(() => {
    const unsubItems = onSnapshot(query(collection(db, 'items'), orderBy('createdAt', 'desc')), (snapshot) => {
      setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)));
    });

    const unsubUsers = onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc')), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
    });

    const unsubAnn = onSnapshot(query(collection(db, 'announcements'), orderBy('createdAt', 'desc')), (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
    });

    const unsubCat = onSnapshot(query(collection(db, 'categories'), orderBy('name', 'asc')), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
      setLoading(false);
    });

    return () => {
      unsubItems();
      unsubUsers();
      unsubAnn();
      unsubCat();
    };
  }, []);

  const handleApproveItem = async (id: string) => {
    await updateDoc(doc(db, 'items', id), { status: 'published', rejectionReason: null });
  };

  const handleRejectItem = async (id: string) => {
    const reason = prompt('请输入拒绝原因：');
    if (reason) {
      await updateDoc(doc(db, 'items', id), { status: 'rejected', rejectionReason: reason });
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (confirm('确定要删除这条信息吗？')) {
      await deleteDoc(doc(db, 'items', id));
    }
  };

  const handleToggleUser = async (id: string, disabled: boolean) => {
    await updateDoc(doc(db, 'users', id), { disabled: !disabled });
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;

    setSubmittingAnn(true);
    try {
      await addDoc(collection(db, 'announcements'), {
        title: annTitle.trim(),
        content: annContent.trim(),
        expiresAt: annExpiry || null,
        adminId: user.uid,
        createdAt: new Date().toISOString()
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnExpiry('');
    } catch (error) {
      console.error('Error posting announcement:', error);
    } finally {
      setSubmittingAnn(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSubmittingCat(true);
    try {
      await addDoc(collection(db, 'categories'), {
        name: newCatName.trim(),
        createdAt: new Date().toISOString()
      });
      setNewCatName('');
    } catch (error) {
      console.error('Error adding category:', error);
    } finally {
      setSubmittingCat(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (confirm('确定要删除这个分类吗？')) {
      await deleteDoc(doc(db, 'categories', id));
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (confirm('确定要删除这条公告吗？')) {
      await deleteDoc(doc(db, 'announcements', id));
    }
  };

  // Stats for Dashboard
  const totalItems = items.length;
  const lostItems = items.filter(i => i.type === 'lost').length;
  const foundItems = items.filter(i => i.type === 'found').length;
  const resolvedItems = items.filter(i => i.status === 'resolved').length;
  const findRate = totalItems > 0 ? ((resolvedItems / totalItems) * 100).toFixed(1) : 0;

  const chartData = [
    { name: '寻物启事', value: lostItems, color: '#ef4444' },
    { name: '失物招领', value: foundItems, color: '#22c55e' },
    { name: '已找回', value: resolvedItems, color: '#3b82f6' }
  ];

  const pieData = [
    { name: '寻物', value: lostItems },
    { name: '招领', value: foundItems }
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-slate-500 font-medium">加载中...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">后台管理系统</h1>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Administrator Dashboard</p>
          </div>
        </div>

        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          {[
            { id: 'dashboard', label: '概览', icon: LayoutDashboard },
            { id: 'items', label: '信息审核', icon: ShieldCheck },
            { id: 'users', label: '用户管理', icon: Users },
            { id: 'categories', label: '分类管理', icon: LayoutDashboard },
            { id: 'announcements', label: '系统公告', icon: Megaphone }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
                activeTab === tab.id ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: '总发布量', value: totalItems, color: 'blue' },
                { label: '寻物启事', value: lostItems, color: 'red' },
                { label: '失物招领', value: foundItems, color: 'green' },
                { label: '找回率', value: `${findRate}%`, color: 'purple' }
              ].map(stat => (
                <div key={stat.label} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                  <p className={cn("text-3xl font-black", `text-${stat.color}-600`)}>{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                    发布数据统计
                  </h3>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#64748b' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        cursor={{ fill: '#f8fafc' }}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <PieChartIcon className="w-5 h-5 text-blue-600" />
                    信息类型占比
                  </h3>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        <Cell fill="#ef4444" />
                        <Cell fill="#22c55e" />
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'items' && (
          <motion.div
            key="items"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">物品信息</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">发布人</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">状态</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                            {item.imageUrl && <img src={item.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{item.title}</p>
                            <p className="text-[10px] text-slate-400 font-medium">{item.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-700">{item.publisherName}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{formatDate(item.createdAt)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                          item.status === 'pending' ? "bg-amber-100 text-amber-600" :
                          item.status === 'published' ? "bg-blue-100 text-blue-600" :
                          "bg-green-100 text-green-600"
                        )}>
                          {item.status === 'pending' ? '待审核' :
                           item.status === 'published' ? '已发布' : '已找回'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {item.status === 'pending' && (
                            <button
                              onClick={() => handleApproveItem(item.id)}
                              className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-all"
                              title="审核通过"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {item.status === 'pending' && (
                            <button
                              onClick={() => handleRejectItem(item.id)}
                              className="p-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-all"
                              title="拒绝"
                            >
                              <AlertCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div
            key="users"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">用户信息</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">角色</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">注册时间</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">状态</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map(u => (
                    <tr key={u.uid} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900 text-sm">{u.displayName}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{u.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                          u.role === 'admin' ? "bg-purple-100 text-purple-600" : "bg-slate-100 text-slate-600"
                        )}>
                          {u.role === 'admin' ? '管理员' : '普通用户'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                          u.disabled ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"
                        )}>
                          {u.disabled ? '已禁用' : '正常'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {u.uid !== user.uid && (
                          <button
                            onClick={() => handleToggleUser(u.uid, !!u.disabled)}
                            className={cn(
                              "px-4 py-1.5 rounded-xl text-xs font-bold transition-all",
                              u.disabled ? "bg-green-50 text-green-600 hover:bg-green-100" : "bg-red-50 text-red-600 hover:bg-red-100"
                            )}
                          >
                            {u.disabled ? '启用' : '禁用'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'categories' && (
          <motion.div
            key="categories"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-1">
              <form onSubmit={handleAddCategory} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 sticky top-24">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-blue-600" />
                  添加新分类
                </h3>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">分类名称</label>
                  <input
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="如：电子产品..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingCat || !newCatName.trim()}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
                >
                  {submittingCat ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : '添加分类'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-bold text-slate-900 px-2">分类列表</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {categories.map(cat => (
                  <div key={cat.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                        <LayoutDashboard className="w-5 h-5" />
                      </div>
                      <span className="font-bold text-slate-900">{cat.name}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(cat.id!)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              {categories.length === 0 && (
                <div className="text-center py-20 bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400">
                  <p className="text-sm font-medium">暂无分类</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'announcements' && (
          <motion.div
            key="announcements"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-1">
              <form onSubmit={handlePostAnnouncement} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 sticky top-24">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-blue-600" />
                  发布新公告
                </h3>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">标题</label>
                  <input
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="公告标题..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">内容</label>
                  <textarea
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    placeholder="公告详细内容..."
                    rows={6}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">过期时间 (可选)</label>
                  <input
                    type="date"
                    value={annExpiry}
                    onChange={(e) => setAnnExpiry(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingAnn || !annTitle.trim() || !annContent.trim()}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
                >
                  {submittingAnn ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : '立即发布'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-bold text-slate-900 px-2">历史公告</h3>
              {announcements.map(ann => (
                <div key={ann.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex gap-4 items-start group">
                  <div className="bg-blue-50 p-3 rounded-2xl text-blue-600 shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">{ann.title}</h4>
                      <button
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{ann.content}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest pt-2">
                      发布于 {formatDate(ann.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
              {announcements.length === 0 && (
                <div className="text-center py-20 bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400">
                  <p className="text-sm font-medium">暂无公告</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
