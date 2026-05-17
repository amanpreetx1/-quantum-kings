'use client';

import React, { useState } from 'react';
import { GameMoment } from '@/lib/chess/moment-detector';
import { GeneratedClip } from '@/lib/video/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { AlertCircle, Download, Share2 } from 'lucide-react';

interface ClipGeneratorProps {
  moment: GameMoment | null;
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (format: 'vertical' | 'horizontal', watermark: boolean) => Promise<GeneratedClip>;
  isGenerating: boolean;
  generatedClip: GeneratedClip | null;
  error: string | null;
}

export function ClipGenerator({
  moment,
  isOpen,
  onClose,
  onGenerate,
  isGenerating,
  generatedClip,
  error,
}: ClipGeneratorProps) {
  const [selectedFormat, setSelectedFormat] = useState<'vertical' | 'horizontal'>('vertical');
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [clipGenerated, setClipGenerated] = useState(false);

  if (!moment) return null;

  const handleGenerate = async () => {
    try {
      await onGenerate(selectedFormat, includeWatermark);
      setClipGenerated(true);
    } catch (err) {
      console.error('Failed to generate clip:', err);
    }
  };

  const getMomentColor = (type: string) => {
    const colors: Record<string, string> = {
      'checkmate': 'bg-purple-600',
      'brilliant-move': 'bg-green-600',
      'sacrifice': 'bg-orange-600',
      'streak': 'bg-yellow-600',
      'fast-victory': 'bg-cyan-600',
      'mistake': 'bg-red-600',
    };
    return colors[type] || 'bg-blue-600';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Generate Viral Clip</DialogTitle>
          <DialogDescription>Create a shareable clip from this amazing moment</DialogDescription>
        </DialogHeader>

        {!clipGenerated ? (
          <div className="space-y-6">
            {/* Moment Preview */}
            <div className={`${getMomentColor(moment.type)} rounded-lg p-6 text-white`}>
              <h3 className="text-2xl font-bold mb-2">{moment.description}</h3>
              <p className="text-sm opacity-90">
                Intensity: <span className="font-bold">{Math.round(moment.intensity)}%</span>
              </p>
              <p className="text-sm opacity-90">
                Move {moment.moveCount}: {moment.playerColor.charAt(0).toUpperCase() + moment.playerColor.slice(1)}
              </p>
            </div>

            {/* Format Selection */}
            <div className="space-y-3">
              <label className="text-sm font-semibold">Video Format</label>
              <div className="grid grid-cols-2 gap-4">
                {(['vertical', 'horizontal'] as const).map(format => (
                  <button
                    key={format}
                    onClick={() => setSelectedFormat(format)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      selectedFormat === format
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`aspect-video bg-gradient-to-br ${format === 'vertical' ? 'from-purple-600' : 'from-blue-600'} to-black rounded mb-2`} />
                    <p className="font-medium capitalize">{format}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      {format === 'vertical' ? '1080x1920' : '1920x1080'}
                    </p>
                    <p className="text-xs text-gray-600">
                      {format === 'vertical' ? 'TikTok, Reels' : 'YouTube, Twitter'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Watermark Toggle */}
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="watermark"
                checked={includeWatermark}
                onChange={e => setIncludeWatermark(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <label htmlFor="watermark" className="text-sm">
                Include Quantum Kings watermark
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start space-x-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full h-12 text-base"
            >
              {isGenerating ? (
                <>
                  <Spinner className="w-4 h-4 mr-2" />
                  Generating...
                </>
              ) : (
                'Generate Clip'
              )}
            </Button>
          </div>
        ) : generatedClip ? (
          <div className="space-y-6">
            {/* Generated Clip Preview */}
            <div className="space-y-3">
              <p className="text-sm font-semibold">Clip Generated Successfully!</p>
              <div className="relative bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center">
                <img src={generatedClip.thumbnail} alt="Clip thumbnail" className="w-full h-full object-cover" />
              </div>
            </div>

            {/* Clip Details */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Duration</p>
                <p className="font-semibold">{(generatedClip.duration / 1000).toFixed(1)}s</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Format</p>
                <p className="font-semibold capitalize">{generatedClip.format}</p>
              </div>
            </div>

            {/* Download and Share Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="h-10">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button className="h-10">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>

            {/* Close Button */}
            <Button variant="ghost" onClick={onClose} className="w-full">
              Close
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
