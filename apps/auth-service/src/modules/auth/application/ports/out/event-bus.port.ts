export abstract class EventBusPort {
  abstract publish(event: string, payload: unknown): void;
}