const channelsByName = new Map<string, Set<FakeBroadcastChannel>>();

class FakeBroadcastChannel extends EventTarget {
  readonly name: string;

  constructor(name: string) {
    super();
    this.name = name;
    const channels = channelsByName.get(name) ?? new Set<FakeBroadcastChannel>();
    channels.add(this);
    channelsByName.set(name, channels);
  }

  postMessage(message: unknown): void {
    for (const channel of channelsByName.get(this.name) ?? []) {
      if (channel !== this) {
        channel.dispatchEvent(new MessageEvent("message", { data: message }));
      }
    }
  }

  close(): void {
    channelsByName.get(this.name)?.delete(this);
  }
}

globalThis.BroadcastChannel = FakeBroadcastChannel as unknown as typeof BroadcastChannel;
