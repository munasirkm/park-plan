export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
}

export declare function confirm(options: ConfirmOptions): Promise<boolean>;
