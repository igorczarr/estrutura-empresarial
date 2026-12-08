export interface ClientExtensions {
  /** Hooks opcionais exclusivos contratados fora do nucleo 80%. */
  customWebhookHeaderName?: string;
}

export const clientExtensions: ClientExtensions = {};
