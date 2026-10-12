// Faux AudioContext qui enregistre tout ce qu'on lui demande, pour tester
// les sons sans rien jouer

export function installFakeAudio(): { calls: string[] } {
  const calls: string[] = [];
  let created = 0;

  const param = (owner: string, name: string) => ({
    setValueAtTime: (value: number, time: number) =>
      calls.push(`${owner}.${name}.setValueAtTime(${value}, ${time})`),
    exponentialRampToValueAtTime: (value: number, time: number) =>
      calls.push(
        `${owner}.${name}.exponentialRampToValueAtTime(${value}, ${time})`,
      ),
  });

  const node = (kind: string, params: string[]) => {
    const id = `${kind}#${created++}`;
    const target: Record<string, unknown> = {
      id,
      connect: (to: { id?: string }) =>
        calls.push(`${id}.connect(${to.id ?? "destination"})`),
      disconnect: () => {},
      start: (time: number) => calls.push(`${id}.start(${time})`),
      stop: (time: number) => calls.push(`${id}.stop(${time})`),
    };
    for (const name of params) target[name] = param(id, name);
    // Les affectations (type, onended) sont enregistrées aussi
    return new Proxy(target, {
      set(object, key, value) {
        if (key === "type") calls.push(`${id}.type = ${value}`);
        object[key as string] = value;
        return true;
      },
    });
  };

  class FakeAudioContext {
    currentTime = 10;
    state = "running";
    destination = {};
    resume() {}
    createOscillator = () => node("oscillateur", ["frequency"]);
    createGain = () => node("gain", ["gain"]);
    createBiquadFilter = () => node("filtre", ["frequency"]);
  }

  Object.assign(globalThis, { AudioContext: FakeAudioContext });
  return { calls };
}
