'use client';

import React, { useState } from 'react';
import { GeneratedClip } from '@/lib/video/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Check } from 'lucide-react';

interface SocialShareDialogProps {
  clip: GeneratedClip | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SocialShareDialog({ clip, isOpen, onClose }: SocialShareDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!clip) return null;

  const clipUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/clips/${clip.id}`;
  const shareText = `Check out this amazing ${clip.momentType.replace('-', ' ')} on Quantum Kings! #QuantumKings #Chess`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(clipUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const platforms = [
    {
      name: 'Twitter / X',
      icon: '𝕏',
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(clipUrl)}`,
    },
    {
      name: 'Facebook',
      icon: 'f',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(clipUrl)}`,
    },
    {
      name: 'LinkedIn',
      icon: 'in',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(clipUrl)}`,
    },
    {
      name: 'Reddit',
      icon: 'r',
      url: `https://reddit.com/submit?url=${encodeURIComponent(clipUrl)}&title=${encodeURIComponent(shareText)}`,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Share Your Clip</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Copy Link Section */}
          <div className="space-y-2">
            <Label htmlFor="clip-url">Clip Link</Label>
            <div className="flex gap-2">
              <Input
                id="clip-url"
                value={clipUrl}
                readOnly
                className="text-sm"
              />
              <Button
                onClick={handleCopyUrl}
                variant="outline"
                size="sm"
                className="w-10"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {/* Share Text */}
          <div className="space-y-2">
            <Label>Share Message</Label>
            <textarea
              defaultValue={shareText}
              readOnly
              className="w-full p-3 border rounded-lg bg-gray-50 text-sm resize-none h-24"
            />
          </div>

          {/* Platform Buttons */}
          <div className="space-y-2">
            <Label>Share to Social Media</Label>
            <div className="grid grid-cols-2 gap-2">
              {platforms.map(platform => (
                <Button
                  key={platform.name}
                  onClick={() => window.open(platform.url, '_blank', 'width=600,height=400')}
                  variant="outline"
                  className="text-sm"
                >
                  {platform.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Hashtag Suggestions */}
          <div className="space-y-2">
            <Label>Suggested Hashtags</Label>
            <div className="flex flex-wrap gap-2">
              {[
                '#QuantumKings',
                `#${clip.momentType.replace('-', '')}`,
                '#Chess',
                '#Gaming',
                '#Viral',
              ].map(tag => (
                <button
                  key={tag}
                  onClick={() => {
                    const text = `${shareText} ${tag}`;
                    navigator.clipboard.writeText(text);
                  }}
                  className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
