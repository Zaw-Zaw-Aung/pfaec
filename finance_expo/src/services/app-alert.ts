export type AppAlertButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

export type AppAlertVariant = 'info' | 'success' | 'warning' | 'danger';

export type AppAlertRequest = {
  title: string;
  message?: string;
  buttons?: AppAlertButton[];
  variant?: AppAlertVariant;
};

type Presenter = (request: AppAlertRequest) => void;

let presenter: Presenter | null = null;
const queue: AppAlertRequest[] = [];

export function registerAppAlertPresenter(next: Presenter | null) {
  presenter = next;
  if (next && queue.length > 0) {
    next(queue.shift()!);
  }
}

function inferVariant(title: string, buttons?: AppAlertButton[]): AppAlertVariant {
  if (buttons?.some((button) => button.style === 'destructive')) return 'danger';
  if (/fail|error|invalid|could not/i.test(title)) return 'warning';
  if (/ready|saved|updated|cleared|deleted|thanks/i.test(title)) return 'success';
  return 'info';
}

export function showAlert(title: string, message?: string, buttons?: AppAlertButton[], variant?: AppAlertVariant) {
  const request: AppAlertRequest = {
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'OK' }],
    variant: variant ?? inferVariant(title, buttons),
  };

  if (presenter) {
    presenter(request);
    return;
  }

  queue.push(request);
}

/** A drop-in replacement for React Native's Alert, rendered by AppAlertDialog. */
export const Alert = { alert: showAlert };

export function dismissAppAlert() {
  if (presenter && queue.length > 0) {
    presenter(queue.shift()!);
  }
}
