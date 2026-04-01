import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Search, LogIn, ShieldCheck, User, Lock, Mail, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    let loginEmail = username;
    let loginPassword = password;

    // Special case for admin
    if (username === 'admin' && password === '123456') {
      loginEmail = 'admin@campus.edu';
      loginPassword = '123456';

      // Check if admin user exists, if not, create it (Bootstrap)
      try {
        const adminDoc = await getDoc(doc(db, 'users', 'admin_uid_placeholder')); // We can't know UID yet
        // Instead of checking UID, we try to sign in, if fails with user-not-found, we create
      } catch (e) {}
    } else if (!username.includes('@')) {
      // Assume studentId login? For simplicity, we'll require email or map studentId to email
      // But user said "账号：admin", so we'll just support email/password for now
      // and maybe a mapping if we had a database of studentIds
      setError('请输入有效的邮箱或管理员账号');
      setLoading(false);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      navigate('/');
    } catch (err: any) {
      console.error('Login error:', err);
      
      // If admin login fails, try to bootstrap it
      if (loginEmail === 'admin@campus.edu') {
        try {
          // Try to create the admin user
          const userCredential = await createUserWithEmailAndPassword(auth, loginEmail, loginPassword);
          await setDoc(doc(db, 'users', userCredential.user.uid), {
            uid: userCredential.user.uid,
            displayName: '系统管理员',
            email: loginEmail,
            studentId: 'ADMIN001',
            phone: '13800000000',
            role: 'admin',
            createdAt: new Date().toISOString()
          });
          navigate('/');
          return;
        } catch (bootstrapErr: any) {
          // If already exists, then it's just a wrong password or other error
          if (bootstrapErr.code === 'auth/email-already-in-use') {
            setError('账号或密码错误');
          } else {
            setError('管理员账号初始化失败');
          }
          return;
        }
      }
      
      setError('账号或密码错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white p-8 rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full space-y-8"
      >
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-blue-200">
            <Search className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            校园失物招领
          </h1>
          <p className="text-slate-500 font-medium">
            欢迎回来，请登录您的账号
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">账号 / 邮箱</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin 或 邮箱"
                required
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">密码</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                required
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-500 font-bold text-center bg-red-50 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
            立即登录
          </button>
        </form>

        <div className="text-center space-y-4">
          <p className="text-sm text-slate-500 font-medium">
            还没有账号？{' '}
            <Link to="/register" className="text-blue-600 font-bold hover:underline">
              立即注册
            </Link>
          </p>
          <div className="flex items-center gap-4 text-slate-300 py-2">
            <div className="h-px bg-slate-100 flex-1" />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              校园通行证
            </span>
            <div className="h-px bg-slate-100 flex-1" />
          </div>
          <div className="grid grid-cols-2 gap-4 text-slate-400">
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[10px] font-medium">安全可靠</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <User className="w-5 h-5" />
              <span className="text-[10px] font-medium">实名认证</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
