import { useState, useEffect, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  TextField,
  BlockStack,
  Banner,
  Text,
} from "@shopify/polaris";
import { TitleBar, SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import {
  getAnnouncementBarText,
  saveAnnouncementBarText,
} from "../services/metafield.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;

  // Try to get from database first
  // @ts-expect-error - Prisma client type may not be updated in IDE, but property exists at runtime
  let settings = await db.announcementBarSettings.findUnique({
    where: { shop },
  });

  // If not in database, try to get from metafield
  if (!settings) {
    const metafieldText = await getAnnouncementBarText(admin);
    if (metafieldText) {
      // Create in database from metafield value
      // @ts-expect-error - Prisma client type may not be updated in IDE, but property exists at runtime
      settings = await db.announcementBarSettings.create({
        data: {
          shop,
          text: metafieldText,
        },
      });
    } else {
      // Create default empty settings
      // @ts-expect-error - Prisma client type may not be updated in IDE, but property exists at runtime
      settings = await db.announcementBarSettings.create({
        data: {
          shop,
          text: "",
        },
      });
    }
  }

  // Also sync to metafield if it doesn't exist or is different
  const metafieldText = await getAnnouncementBarText(admin);
  if (metafieldText !== settings.text) {
    // Sync database value to metafield
    await saveAnnouncementBarText(admin, settings.text);
  }

  return json({ settings });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;

  const formData = await request.formData();
  const text = formData.get("text") as string;
  const textValue = text || "";

  try {
    // Save to database
    // @ts-expect-error - Prisma client type may not be updated in IDE, but property exists at runtime
    const settings = await db.announcementBarSettings.upsert({
      where: { shop },
      update: { text: textValue },
      create: {
        shop,
        text: textValue,
      },
    });

    // Also save to app metafield
    const metafieldResult = await saveAnnouncementBarText(admin, textValue);

    if (!metafieldResult.success) {
      console.error("Failed to save to metafield:", metafieldResult.error);
      // Still return success since database save worked
      // But log the metafield error
    }

    return json({ success: true, settings });
  } catch (error) {
    console.error("Error saving settings:", error);
    return json(
      { success: false, error: "Failed to save settings" },
      { status: 500 }
    );
  }
};

export default function Index() {
  const { settings } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [text, setText] = useState(settings?.text || "");
  const [hasChanges, setHasChanges] = useState(false);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);

  // Update text when settings change
  useEffect(() => {
    if (settings?.text !== undefined) {
      setText(settings.text);
      setHasChanges(false);
    }
  }, [settings]);

  // Handle successful save
  useEffect(() => {
    if (fetcher.data?.success) {
      setHasChanges(false);
      setShowSuccessBanner(true);
      shopify.toast.show("Settings saved successfully");
      
      // Auto-dismiss success banner after 3 seconds
      const timer = setTimeout(() => {
        setShowSuccessBanner(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [fetcher.data, shopify]);

  const handleTextChange = useCallback((value: string) => {
    setText(value);
    setHasChanges(value !== (settings?.text || ""));
  }, [settings?.text]);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.append("text", text);
    fetcher.submit(formData, { method: "POST" });
  }, [text, fetcher]);

  const handleDiscard = useCallback(() => {
    setText(settings?.text || "");
    setHasChanges(false);
  }, [settings?.text]);

  const isLoading = fetcher.state === "submitting";

  return (
    <Page>
      <TitleBar title="Announcement Bar Settings" />
      <SaveBar open={hasChanges}>
        <button
          variant="primary"
          onClick={handleSave}
          disabled={isLoading}
        >
          {isLoading ? "Saving..." : "Save"}
        </button>
        <button onClick={handleDiscard} disabled={isLoading}>
          Discard
        </button>
      </SaveBar>
      <BlockStack gap="500">
        {showSuccessBanner && (
          <Banner
            tone="success"
            onDismiss={() => setShowSuccessBanner(false)}
          >
            Settings saved successfully!
          </Banner>
        )}

        {fetcher.data?.error && (
          <Banner tone="critical">
            {fetcher.data.error}
          </Banner>
        )}

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Announcement Bar Text
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    Enter the text that will be displayed in your announcement bar.
                    This text will appear at the top of your store.
                  </Text>
                </BlockStack>
                <TextField
                  label="Announcement Text"
                  value={text}
                  onChange={handleTextChange}
                  placeholder="Enter your announcement text here..."
                  autoComplete="off"
                  helpText="This text will be displayed in your store's announcement bar"
                />
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
