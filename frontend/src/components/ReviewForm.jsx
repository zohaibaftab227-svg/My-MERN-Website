import { useState } from 'react';
import toast from 'react-hot-toast';
import StarRating from './StarRating';
import { createReview } from '../services/productService';
import { getErrorMessage } from '../services/api';

export default function ReviewForm({ productId, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error('Pick a star rating first');
    setBusy(true);
    try {
      await createReview({ product: productId, rating, comment });
      toast.success('Thanks for your review');
      setRating(0);
      setComment('');
      onDone?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="panel space-y-3 p-5">
      <h3 className="text-lg font-bold">Write a review</h3>
      <div>
        <span className="label">Your rating</span>
        <StarRating value={rating} onChange={setRating} size={26} />
      </div>
      <div>
        <label htmlFor="review-comment" className="label">Comment</label>
        <textarea id="review-comment" rows={3} className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you think?" />
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? 'Posting...' : 'Post review'}</button>
    </form>
  );
}
