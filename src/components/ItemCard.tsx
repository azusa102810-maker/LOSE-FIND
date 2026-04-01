import { Link } from 'react-router-dom';
import { Item } from '../types';
import { MapPin, Clock, Tag, ChevronRight } from 'lucide-react';
import { cn, formatDate } from '../lib/utils';

interface ItemCardProps {
  item: Item;
}

export default function ItemCard({ item }: ItemCardProps) {
  return (
    <Link
      to={`/item/${item.id}`}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all duration-300 flex flex-col"
    >
      <div className="relative aspect-video overflow-hidden bg-slate-100">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <Tag className="w-12 h-12 opacity-20" />
          </div>
        )}
        <div className={cn(
          "absolute top-3 left-3 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm",
          item.type === 'lost' ? "bg-red-500 text-white" : "bg-green-500 text-white"
        )}>
          {item.type === 'lost' ? '寻物' : '招领'}
        </div>
        {item.status === 'resolved' && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white/90 text-slate-900 px-4 py-1 rounded-full text-sm font-bold shadow-lg">
              已找回
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase">
            {item.category}
          </span>
          <span className="text-[10px] text-slate-400 font-medium">
            {formatDate(item.createdAt)}
          </span>
        </div>

        <h3 className="font-bold text-slate-900 mb-2 line-clamp-1 group-hover:text-blue-600 transition-colors">
          {item.title}
        </h3>

        <p className="text-sm text-slate-500 line-clamp-2 mb-4 flex-1">
          {item.description}
        </p>

        <div className="space-y-1.5 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span className="line-clamp-1">{item.location}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{formatDate(item.time)}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs font-medium text-blue-600">
          <span>查看详情</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </Link>
  );
}
