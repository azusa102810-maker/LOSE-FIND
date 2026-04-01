import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { UserProfile } from '../types';
import { Search, PlusCircle, User, LogOut, ShieldCheck, Home } from 'lucide-react';
import { cn } from '../lib/utils';

interface NavbarProps {
  user: UserProfile | null;
}

export default function Navbar({ user }: NavbarProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 max-w-7xl h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-blue-600 font-bold text-xl">
          <Search className="w-6 h-6" />
          <span className="hidden sm:inline">校园失物招领</span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <Link to="/" className="text-slate-600 hover:text-blue-600 flex items-center gap-1 text-sm font-medium">
            <Home className="w-4 h-4" />
            <span className="hidden md:inline">首页</span>
          </Link>

          {user && (
            <>
              <Link to="/post" className="text-slate-600 hover:text-blue-600 flex items-center gap-1 text-sm font-medium">
                <PlusCircle className="w-4 h-4" />
                <span className="hidden md:inline">发布</span>
              </Link>

              <Link to="/profile" className="text-slate-600 hover:text-blue-600 flex items-center gap-1 text-sm font-medium">
                <User className="w-4 h-4" />
                <span className="hidden md:inline">个人中心</span>
              </Link>

              {user.role === 'admin' && (
                <Link to="/admin" className="text-slate-600 hover:text-blue-600 flex items-center gap-1 text-sm font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="hidden md:inline">后台管理</span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-600 flex items-center gap-1 text-sm font-medium cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">退出</span>
              </button>
            </>
          )}

          {!user && (
            <Link
              to="/login"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              登录 / 注册
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
