import { Announcement } from '../types';
import { Megaphone, Clock } from 'lucide-react';
import { formatDate } from '../lib/utils';

interface AnnouncementCardProps {
  announcement: Announcement;
}

export default function AnnouncementCard({ announcement }: AnnouncementCardProps) {
  return (
    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-4 items-start">
      <div className="bg-blue-600 p-2 rounded-lg text-white shrink-0">
        <Megaphone className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-blue-900">{announcement.title}</h3>
          <div className="flex items-center gap-1 text-[10px] text-blue-600 font-medium">
            <Clock className="w-3 h-3" />
            <span>{formatDate(announcement.createdAt)}</span>
          </div>
        </div>
        <p className="text-sm text-blue-800/80 leading-relaxed">
          {announcement.content}
        </p>
      </div>
    </div>
  );
}
