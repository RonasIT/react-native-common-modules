import { omit } from 'lodash-es';
import Pusher, { ChannelAuthorizationCallback } from 'pusher-js';
import { ChannelAuthorizationRequestParams } from 'pusher-js/types/src/core/auth/options';
import { BaseWebSocketService } from './base-service';
import { WebSocketHandlers, WebSocketListener } from './types';

type PortLike = number | object;

/**
 * WebSocketService manages WebSocket connections using [Pusher](https://pusher.com/) for web applications.
 *
 * > Required dependencies: `pusher-js`
 *
 * Public methods:
 * - {@link init} — Initialize the Pusher client.
 * - {@link connect} — Connect to the Pusher server.
 * - {@link disconnect} — Disconnect from the Pusher server.
 * - {@link subscribeToChannel} — Subscribe and listen to channel events.
 * - {@link unsubscribeFromChannel} — Unsubscribe listener or entire channel.
 */
export class WebSocketService<TChannelName extends string = string> extends BaseWebSocketService<TChannelName> {
  private pusher?: Pusher;

  /** @inheritdoc */
  public init(tokenGetter?: string | (() => string), handlers: WebSocketHandlers = {}): void {
    const authURL = this.options.authURL;
    // NOTE: @pusher/pusher-websocket-react-native >= 1.3.6 types ports as wrapper `Number`, pusher-js expects `number`
    const { wsPort, wssPort, ...restHandlers } = handlers as WebSocketHandlers & {
      wsPort?: PortLike;
      wssPort?: PortLike;
    };
    this.pusher = new Pusher(this.options.apiKey, {
      ...omit(this.options, ['authURL', 'apiKey', 'useTLS']),
      forceTLS: this.options.useTLS,
      cluster: this.options.cluster,
      channelAuthorization: authURL
        ? {
            // workaround for https://github.com/pusher/pusher-js/issues/715
            endpoint: '',
            transport: 'ajax',
            customHandler: async (
              { socketId, channelName }: ChannelAuthorizationRequestParams,
              callback: ChannelAuthorizationCallback,
            ) => {
              const authData = await this.authorize(channelName, socketId, tokenGetter);
              callback(null, authData);
            },
          }
        : undefined,
      ...restHandlers,
      ...(wsPort !== undefined && { wsPort: Number(wsPort) }),
      ...(wssPort !== undefined && { wssPort: Number(wssPort) }),
    });
  }

  /** @inheritdoc */
  public connect(): void {
    return this.pusher?.connect();
  }

  /** @inheritdoc */
  public disconnect(): void {
    return this.pusher?.disconnect();
  }

  /** @inheritdoc */
  public override subscribeToChannel(channelName: TChannelName, onEvent: WebSocketListener): void {
    if (!this.pusher) {
      return;
    }

    super.subscribeToChannel(channelName, onEvent);
    this.pusher
      .subscribe(channelName)
      .bind('pusher:subscription_error', () => this.onSubscriptionError(channelName))
      .bind_global(this.getEventHandler(channelName));
  }

  /** @inheritdoc */
  public override unsubscribeFromChannel(channelName: TChannelName, onEvent: WebSocketListener): void {
    if (!this.pusher) {
      return;
    }

    super.unsubscribeFromChannel(channelName, onEvent);

    if (!this.channels[channelName] || this.channels[channelName].length === 0) {
      this.pusher.unsubscribe(channelName);
    }
  }

  private onSubscriptionError(channelName: string): void {
    this.pusher?.subscribe(channelName).bind_global(this.getEventHandler(channelName));
  }

  private getEventHandler(channelName: string) {
    return (eventName: string, data: any): void => {
      this.channels[channelName].forEach((listener) => listener({ channelName, eventName, data }));
    };
  }
}
