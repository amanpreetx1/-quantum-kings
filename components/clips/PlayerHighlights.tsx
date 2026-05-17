'use client';

import React, { useState } from 'react';
import { GeneratedClip } from '@/lib/video/types';
import { MomentType } from '@/lib/chess/moment-detector';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, Share2, Download } from 'lucide-react';
import { ShareButtons } from './ShareButtons';

interface PlayerHighlightsProps {
  clips?: GeneratedClip[];
  playerName?: string;
  playerRating?: number;
  isLoading?: boolean;
}

export function PlayerHighlights({
  clips = [],
  playerName = 'Player',
  playerRating = 1600,
  isLoading = false,
}: PlayerHighlightsProps) {
  const [selectedMomentType, setSelectedMomentType] = useState<MomentType | 'all'>('all');

  const momentTypes: (MomentType | 'all')[] = [
    'all',
    'checkmate',
    'brilliant-move',
    'sacrifice',
    'streak',
    'fast-victory',
    'mistake',
  ];

  const filteredClips = clips.filter(clip => 
    selectedMomentType === 'all' ? true : clip.momentType === selectedMomentType
  );

  const getMomentStats = () => {
    const stats: Record<MomentType, number> = {
      'checkmate': 0,
      'brilliant-move': 0,
      'sacrifice': 0,
      'streak': 0,
      'fast-victory': 0,
      'mistake': 0,
    };

    clips.forEach(clip => {
      stats[clip.momentType]++;
    });

    return stats;
  };

  const stats = getMomentStats();
  const totalViews = clips.reduce((sum, clip) => sum + clip.viewCount, 0);

  const getMomentColor = (type: string) => {
    const colors: Record<string, string> = {
      'checkmate': 'from-purple-600 to-purple-800',
      'brilliant-move': 'from-green-600 to-green-800',
      'sacrifice': 'from-orange-600 to-orange-800',
      'streak': 'from-yellow-600 to-yellow-800',
      'fast-victory': 'from-cyan-600 to-cyan-800',
      'mistake': 'from-red-600 to-red-800',
    };
    return colors[type] || 'from-blue-600 to-blue-800';
  };

  if (isLoading) {
    return <div className="text-center py-12">Loading highlights...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Player Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-lg">
        <h1 className="text-4xl font-bold mb-2">{playerName}</h1>
        <p className="text-lg opacity-90 mb-6">Rating: {playerRating}</p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white/20 rounded-lg p-4">
            <p className="text-sm opacity-75">Total Clips</p>
            <p className="text-3xl font-bold">{clips.length}</p>
          </div>
          <div className="bg-white/20 rounded-lg p-4">
            <p className="text-sm opacity-75">Total Views</p>
            <p className="text-3xl font-bold">{totalViews > 1000 ? `${(totalViews / 1000).toFixed(1)}K` : totalViews}</p>
          </div>
          <div className="bg-white/20 rounded-lg p-4">
            <p className="text-sm opacity-75">Best Moment</p>
            <p className="text-3xl font-bold">{Math.max(...clips.map(c => c.viewCount), 0) > 1000 ? `${(Math.max(...clips.map(c => c.viewCount), 0) / 1000).toFixed(1)}K` : Math.max(...clips.map(c => c.viewCount), 0)}</p>
          </div>
          <div className="bg-white/20 rounded-lg p-4">
            <p className="text-sm opacity-75">Avg Duration</p>
            <p className="text-3xl font-bold">{(clips.length > 0 ? clips.reduce((sum, c) => sum + c.duration, 0) / clips.length / 1000 : 0).toFixed(1)}s</p>
          </div>
        </div>
      </div>

      {clips.length > 0 ? (
        <>
          {/* Filter Tabs */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Highlight Reel</h2>
            <div className="flex flex-wrap gap-2">
              {momentTypes.map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedMomentType(type)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    selectedMomentType === type
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span className="capitalize">
                    {type === 'all' ? 'All' : type.replace('-', ' ')}
                  </span>
                  {type !== 'all' && (
                    <span className="ml-2 text-sm opacity-75">
                      ({stats[type as MomentType]})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Clips Grid */}
          {filteredClips.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredClips.map(clip => (
                <Card key={clip.id} className={`overflow-hidden hover:shadow-xl transition-all group bg-gradient-to-br ${getMomentColor(clip.momentType)}`}>
                  <div className="relative bg-black overflow-hidden aspect-video">
                    <img
                      src={clip.thumbnail}
                      alt="Highlight"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 opacity-80"
                    />

                    {/* Moment Badge */}
                    <div className="absolute top-3 left-3">
                      <Badge className="bg-white text-gray-900 capitalize">
                        {clip.momentType.replace('-', ' ')}
                      </Badge>
                    </div>

                    {/* View Count */}
                    <div className="absolute bottom-3 right-3 bg-black/70 px-3 py-1 rounded-full flex items-center gap-1 text-white text-sm">
                      <Eye className="w-4 h-4" />
                      {clip.viewCount > 1000 ? `${(clip.viewCount / 1000).toFixed(1)}K` : clip.viewCount}
                    </div>
                  </div>

                  <div className="p-4 bg-white space-y-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">
                        {new Date(clip.createdAt).toLocaleDateString()} • {(clip.duration / 1000).toFixed(1)}s
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                        {clip.format}
                      </span>
                      <span className="text-xs text-gray-600">{clip.shareCount} shares</span>
                    </div>

                    <ShareButtons clip={clip} />
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">No {selectedMomentType === 'all' ? 'clips' : selectedMomentType.replace('-', ' ')} found</p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500">No highlights yet. Play some amazing games!</p>
        </div>
      )}
    </div>
  );
}
