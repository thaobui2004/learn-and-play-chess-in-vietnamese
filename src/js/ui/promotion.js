// Dialog that asks which piece a pawn becomes.
const dialog = () => document.getElementById('promo');

export function askPromotion(options, onPick) {
  const box = dialog();
  box.hidden = false;
  box.querySelectorAll('button').forEach((button) => {
    button.onclick = () => {
      box.hidden = true;
      onPick(options.find((move) => move.promo === button.value));
    };
  });
  box.querySelector('button').focus();
}

export const closePromotion = () => (dialog().hidden = true);
