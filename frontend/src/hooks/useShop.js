import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { addCartItem } from '../redux/cartSlice';
import { toggleWishlistItem } from '../redux/wishlistSlice';
import { idOf } from '../utils/format';

export default function useShop() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const wishlist = useSelector((s) => s.wishlist.items);

  const needLogin = () => {
    toast('Please sign in first');
    navigate('/login', { state: { from: location.pathname + location.search } });
  };

  const addToCart = async (product, quantity = 1) => {
    const res = await dispatch(addCartItem({ productId: idOf(product), quantity, product }));
    if (addCartItem.fulfilled.match(res)) toast.success('Added to cart');
    else toast.error(res.payload || 'Could not add to cart');
  };

  const isWishlisted = (product) => wishlist.some((p) => p._id === idOf(product));

  const toggleWish = async (product) => {
    if (!user) return needLogin();
    const was = isWishlisted(product);
    const res = await dispatch(toggleWishlistItem(idOf(product)));
    if (toggleWishlistItem.fulfilled.match(res)) {
      toast.success(was ? 'Removed from wishlist' : 'Saved to wishlist');
    } else toast.error(res.payload || 'Could not update wishlist');
  };

  return { user, addToCart, toggleWish, isWishlisted };
}
