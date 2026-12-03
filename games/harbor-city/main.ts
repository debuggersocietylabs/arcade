import { mountGame } from '@shared/mount';
import { createGame } from './game';
import { finishLoading } from './loading';

void mountGame(async (context) => {
  try {
    return await createGame(context);
  } catch (error) {
    // A failed asset must not leave a rendering loop or opaque loading screen over the fatal message.
    context.engine.dispose();
    throw error;
  }
}).then(finishLoading, finishLoading);
