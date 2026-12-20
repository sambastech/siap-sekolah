export function appendMetadata<T>(key: string, value: T): MethodDecorator & ClassDecorator {
  const decorator = (
    target: object,
    _propertyKey?: string | symbol,
    descriptor?: PropertyDescriptor,
  ): void => {
    const holder = (descriptor ? descriptor.value : target) as object;
    const previous = (Reflect.getOwnMetadata(key, holder) as T[] | undefined) ?? [];
    Reflect.defineMetadata(key, [...previous, value], holder);
  };
  return decorator;
}
