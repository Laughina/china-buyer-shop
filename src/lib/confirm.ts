export function confirmAction(message: string): Promise<boolean> {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'action-dialog';
    dialog.setAttribute('aria-label', 'Подтверждение');
    const text = document.createElement('p');
    text.textContent = message;
    const cancel = document.createElement('button');
    cancel.textContent = 'Отмена';
    cancel.onclick = () => dialog.close();
    const accept = document.createElement('button');
    accept.textContent = 'Подтвердить';
    accept.onclick = () => dialog.close('yes');
    dialog.append(text, cancel, accept);
    document.body.append(dialog);
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    };
    dialog.showModal();
  });
}
