import type { Admin } from "@shopify/shopify-app-remix/server";

const SET_METAFIELDS_MUTATION = `#graphql
  mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        id
        namespace
        key
        value
        type
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const GET_APP_METAFIELD_QUERY = `#graphql
  query GetAppMetafield($namespace: String!, $key: String!) {
    currentAppInstallation {
      id
      metafield(namespace: $namespace, key: $key) {
        id
        namespace
        key
        value
        type
      }
    }
  }
`;

const GET_APP_INSTALLATION_ID_QUERY = `#graphql
  query GetAppInstallationId {
    currentAppInstallation {
      id
    }
  }
`;

/**
 * Get announcement bar text from app metafield
 */
export async function getAnnouncementBarText(
  admin: Admin
): Promise<string | null> {
  try {
    const response = await admin.graphql(GET_APP_METAFIELD_QUERY, {
      variables: {
        namespace: "announcement_bar",
        key: "text",
      },
    });

    const data = await response.json();

    if (data.data?.currentAppInstallation?.metafield?.value) {
      return data.data.currentAppInstallation.metafield.value;
    }

    return null;
  } catch (error) {
    console.error("Error getting announcement bar text:", error);
    return null;
  }
}

/**
 * Save announcement bar text to app metafield
 */
export async function saveAnnouncementBarText(
  admin: Admin,
  text: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // First, get the app installation ID
    const appResponse = await admin.graphql(GET_APP_INSTALLATION_ID_QUERY);
    const appData = await appResponse.json();
    const appInstallationId = appData.data?.currentAppInstallation?.id;

    if (!appInstallationId) {
      return {
        success: false,
        error: "Could not find app installation ID",
      };
    }

    // Set the metafield
    const response = await admin.graphql(SET_METAFIELDS_MUTATION, {
      variables: {
        metafields: [
          {
            ownerId: appInstallationId,
            namespace: "announcement_bar",
            key: "text",
            type: "single_line_text_field",
            value: text || "",
          },
        ],
      },
    });

    const data = await response.json();

    if (data.data?.metafieldsSet?.userErrors?.length > 0) {
      console.error("Metafield save errors:", data.data.metafieldsSet.userErrors);
      return {
        success: false,
        error: data.data.metafieldsSet.userErrors[0].message,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Error saving announcement bar text:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

