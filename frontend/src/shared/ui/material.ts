// Registers the Material Design 3 web components (@material/web) used by the app,
// and the M3 type scale classes (md-typescale-*).
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/progress/circular-progress.js';
import '@material/web/icon/icon.js';
import '@material/web/iconbutton/icon-button.js';
import { styles as typescale } from '@material/web/typography/md-typescale-styles.js';

if (typescale.styleSheet) document.adoptedStyleSheets.push(typescale.styleSheet);
