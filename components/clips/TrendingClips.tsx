'use client';

import React, { useState, useEffect } from 'react';
import { GeneratedClip } from '@/lib/video/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Share2 } from 'lucide-react';
import { ShareButtons } from './ShareButtons';

interface TrendingClipsProps {
  clips?: GeneratedClip[];
  isLoading?: boolean;
}

export function TrendingClips({ clips = [], isLoading = false }: TrendingClipsProps) {
  const [sortBy, setSortBy] = useState<'views' | 'recent'>('views');

  const sortedClips = [...clips].sort((a, b) => {
    if (sortBy === 'views') {
      return b.viewCount - a.viewCount;
    }
    return b.createdAt - a.createdAt;
  });

  const getMomentBadgeColor = (type: string) => {
    const colors: Record<string, string> = {
      'checkmate': 'bg-purple-100 text-purple-800',
      'brilliant-move': 'bg-green-100 text-green-800',
      'sacrifice': 'bg-orange-100 text-orange-800',
      'streak': 'bg-yellow-100 text-yellow-800',
      'fast-victory': 'bg-cyan-100 text-cyan-800',
      'mistake': 'bg-red-100 text-red-800',
    };
    return colors[type] || 'bg-blue-100 text-blue-800';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-48 bg-gray-200 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (clips.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No viral clips yet. Play some amazing games!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setSortBy('views')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            sortBy === 'views'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Most Popular
        </button>
        <button
          onClick={() => setSortBy('recent')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            sortBy === 'recent'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Most Recent
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sortedClips.map(clip => (
          <Card key={clip.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group">
            {/* Thumbnail */}
            <div className="relative bg-black overflow-hidden aspect-video">
              <img
                src={clip.thumbnail}
                alt="Clip thumbnail"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />

              {/* Badge overlay */}
              <div className="absolute top-2 left-2">
                <Badge className={getMomentBadgeColor(clip.momentType)}>
                  {clip.momentType.replace('-', ' ')}
                </Badge>
              </div>

              {/* View count overlay */}
              <div className="absolute bottom-2 right-2 bg-black/70 px-3 py-1 rounded-full flex items-center gap-1 text-white text-sm">
                <Eye className="w-4 h-4" />
                {clip.viewCount > 1000 ? `${(clip.viewCount / 1000).toFixed(1)}K` : clip.viewCount}
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-600">
                  {(clip.duration / 1000).toFixed(1)}s • {clip.format}
                </p>
              </div>

              <p className="text-sm text-gray-700 line-clamp-2">
                {clip.momentType === 'checkmate' && 'Checkmate victory!'}
                {clip.momentType === 'brilliant-move' && 'Brilliant tactical move'}
                {clip.momentType === 'sacrifice' && 'Daring material sacrifice'}
                {clip.momentType === 'streak' && 'Amazing winning streak'}
                {clip.momentType === 'fast-victory' && 'Quick checkmate victory'}
                {clip.momentType === 'mistake' && 'Epic blunder comeback'}
              </p>

              {/* Stats */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Created {new Date(clip.createdAt).toLocaleDateString()}</span>
                <span>{clip.shareCount} shares</span>
              </div>

              {/* Share buttons */}
              <ShareButtons clip={clip} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
