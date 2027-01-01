import { createRoot } from 'react-dom/client';
import '@fontsource-variable/gabarito';
import '@fontsource-variable/figtree';
import './styles.css';
import { App } from './app.jsx';
import { CatchErrors } from './trouble.jsx';

createRoot(document.getElementById('root')).render(
  <CatchErrors>
    <App />
  </CatchErrors>,
);
