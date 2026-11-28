import React, { useState } from 'react';
import {
  Star,
  X,
  CheckCircle2,
  Heart,
  Send,
  MessageSquare
} from 'lucide-react';
import { UserFeedback } from '@mednivo/types';
import { supportService } from '../../../../api/src/support.service';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  userAlias?: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  userAlias = 'Mehta Family Caregiver',
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<UserFeedback['category']>('OVERALL_EXPERIENCE');
  const [comment, setComment] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    supportService.submitFeedback({
      rating,
      category,
      comment,
      userAlias
    });

    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setComment('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#0E1526] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-brand-gold/15 text-brand-gold">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Share Your Experience
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Help us make Gujarat pharmacy search better
              </p>
            </div>
          </div>

          <button
            onClick={handleResetAndClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-4 flex-1 flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Thank You for Helping Patients!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                Your feedback directly guides our pharmacy onboarding and LiveStock verification engineers.
              </p>
            </div>

            <button
              onClick={handleResetAndClose}
              className="w-full py-3 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand/90 transition"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4 overflow-y-auto flex-1">
            {/* 5-Star Interactive Rating */}
            <div className="text-center py-2">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Rate Your Experience
              </label>
              <div className="flex items-center justify-center space-x-2">
                {[1, 2, 3, 4, 5].map(star => {
                  const filled = hoverRating ? hoverRating >= star : rating >= star;
                  return (
                    <button
                      type="button"
                      key={star}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          filled
                            ? 'text-brand-gold fill-brand-gold'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Chips */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'OVERALL_EXPERIENCE', label: 'Overall App Experience' },
                  { id: 'STOCK_ACCURACY', label: 'Stock Accuracy' },
                  { id: 'SPEED', label: 'Search / Reservation Speed' },
                  { id: 'SUGGESTION', label: 'Feature Suggestion' },
                ].map(c => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setCategory(c.id as any)}
                    className={`py-2 px-3 rounded-xl text-left border text-xs font-semibold transition ${
                      category === c.id
                        ? 'bg-brand/10 border-brand text-brand dark:text-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Comment */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Your Thoughts
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you like? What could be clearer or faster?"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand resize-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md hover:bg-brand/90 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Feedback</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
