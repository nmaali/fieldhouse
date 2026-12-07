import {
  Badge,
  Button,
  Card,
  Dialog,
  Flex,
  Heading,
  Tabs,
  Text,
  Theme,
} from "@fieldhouse/themes";

type Appearance = "light" | "dark";

/** One of each component under test, in a single appearance. */
function Showcase({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="indigo">
      <Flex direction="column" gap="4" p="5">
        <Heading size="4">{appearance === "light" ? "Light" : "Dark"}</Heading>

        <Flex gap="3" align="center" wrap="wrap">
          <Button>Solid</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="outline">Outline</Button>
          <Badge>Live</Badge>
          <Badge color="gray">Final</Badge>
        </Flex>

        <Card>
          <Text as="p" size="2">
            A card from the forked Radix Themes.
          </Text>
        </Card>

        <Dialog.Root>
          <Dialog.Trigger>
            <Button variant="surface">Open dialog</Button>
          </Dialog.Trigger>
          <Dialog.Content maxWidth="400px">
            <Dialog.Title>Dialog</Dialog.Title>
            <Dialog.Description size="2">
              Rendered by the fork.
            </Dialog.Description>
            <Flex justify="end" mt="4">
              <Dialog.Close>
                <Button>Close</Button>
              </Dialog.Close>
            </Flex>
          </Dialog.Content>
        </Dialog.Root>

        <Tabs.Root defaultValue="box">
          <Tabs.List>
            <Tabs.Trigger value="box">Box score</Tabs.Trigger>
            <Tabs.Trigger value="plays">Plays</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="box">
            <Text size="2">Box score tab.</Text>
          </Tabs.Content>
          <Tabs.Content value="plays">
            <Text size="2">Plays tab.</Text>
          </Tabs.Content>
        </Tabs.Root>
      </Flex>
    </Theme>
  );
}

/** Smoke page: the fork's components side by side in light and dark. */
export function App() {
  return (
    <Theme>
      <Flex wrap="wrap">
        <Showcase appearance="light" />
        <Showcase appearance="dark" />
      </Flex>
    </Theme>
  );
}
