'use client';

import React from 'react';
import { GeneratedClip } from '@/lib/video/types';
import { Button } from '@/components/ui/button';
import { Share2, Download, Copy, Heart } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ShareButtonsProps {
  clip: GeneratedClip;
  onShare?: (platform: string) => void;
}

export function ShareButtons({ clip, onShare }: ShareButtonsProps) {
  const handleCopyLink = async () => {
    // In production, this would copy the actual clip URL
    const text = `Check out this amazing Quantum Kings moment! ${window.location.origin}/clips/${clip.id}`;
    try {
      await navigator.clipboard.writeText(text);
      alert('Link copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleDownload = async () => {
    try {
      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = clip.videoUrl;
      link.download = `quantum-kings-${clip.momentType}-${clip.id}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  const handleSocialShare = (platform: string) => {
    const clipUrl = `${window.location.origin}/clips/${clip.id}`;
    const text = `Just generated an amazing ${clip.momentType} clip on Quantum Kings!`;
    
    const urls: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(clipUrl)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(clipUrl)}`,
      tiktok: `https://www.tiktok.com/`,
      instagram: `https://www.instagram.com/`,
    };

    if (urls[platform]) {
      window.open(urls[platform], '_blank', 'width=600,height=400');
      onShare?.(platform);
    }
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyLink}
        className="flex items-center gap-2"
      >
        <Copy className="w-4 h-4" />
        Copy Link
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={handleDownload}
        className="flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        Download
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="flex items-center gap-2">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleSocialShare('twitter')}>
            <span>Twitter / X</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleSocialShare('facebook')}>
            <span>Facebook</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleSocialShare('tiktok')}>
            <span>TikTok</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleSocialShare('instagram')}>
            <span>Instagram</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
