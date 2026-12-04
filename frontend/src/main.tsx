import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import { store } from './app/store';
import App from './app/App';

createRoot(document.getElementById('root')!).render(<Provider store={store}><App /></Provider>);
