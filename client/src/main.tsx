import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store';
import { fetchCurrentUser } from './features/userAuth/userAuthSlice';
import { fetchWishlistIds } from './features/wishlist/wishlistSlice';
import App from './App';
import './index.css';

function Bootstrap() {
  useEffect(() => {
    if (store.getState().userAuth.token) {
      store.dispatch(fetchCurrentUser()).then((action) => {
        if (fetchCurrentUser.fulfilled.match(action)) {
          store.dispatch(fetchWishlistIds());
        }
      });
    }
  }, []);

  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <Bootstrap />
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
