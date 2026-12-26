import React from "react";
import { StyleSheet, View } from "react-native";

type Nodes = ReadonlyMap<string, React.ReactNode>;
type Host = { set: (id: string, node: React.ReactNode) => void; remove: (id: string) => void };

const HostContext = React.createContext<Host | null>(null);
const NodesContext = React.createContext<Nodes>(new Map());
const OpenContext = React.createContext(false);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = React.useState<Nodes>(new Map());

  const host = React.useMemo<Host>(
    () => ({
      set: (id, node) => setNodes((prev) => new Map(prev).set(id, node)),
      remove: (id) =>
        setNodes((prev) => {
          const next = new Map(prev);
          next.delete(id);
          return next;
        })
    }),
    []
  );

  return (
    <HostContext.Provider value={host}>
      <OpenContext.Provider value={nodes.size > 0}>
        <NodesContext.Provider value={nodes}>{children}</NodesContext.Provider>
      </OpenContext.Provider>
    </HostContext.Provider>
  );
}

/**
 * Renders sheets above the app in the same window, so back, keyboard and insets behave as on any
 * screen. Sheets read context from here, so every other provider must wrap it.
 */
export function PortalRoot({ children }: { children: React.ReactNode }) {
  const nodes = React.useContext(NodesContext);
  const open = nodes.size > 0;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        importantForAccessibility={open ? "no-hide-descendants" : "auto"}
        accessibilityElementsHidden={open}
      >
        {children}
      </View>
      {[...nodes].map(([id, node]) => (
        <View key={id} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {node}
        </View>
      ))}
    </View>
  );
}

export const useSheetOpen = () => React.useContext(OpenContext);

export function Portal({ children }: { children: React.ReactNode }) {
  const host = React.useContext(HostContext);
  const id = React.useId();
  React.useLayoutEffect(() => {
    host?.set(id, children);
  }, [host, id, children]);
  React.useLayoutEffect(() => () => host?.remove(id), [host, id]);
  return null;
}
