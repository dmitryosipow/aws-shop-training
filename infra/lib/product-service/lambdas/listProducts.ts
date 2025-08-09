import { DynamoDBClient, ScanCommand, GetItemCommand } from "@aws-sdk/client-dynamodb";
import { allowedOrigins } from "../product-service-stack";
import { unmarshall } from "@aws-sdk/util-dynamodb";

const client = new DynamoDBClient({ region: process.env.AWS_REGION });

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;
const STOCK_TABLE = process.env.STOCK_TABLE!;

export const handler = async (event: any) => {
  console.log('Received event:', JSON.stringify(event, null, 2));

  const origin = event.headers?.origin || '';
  const isValidOrigin = allowedOrigins.includes(origin);

  try {
    // 1. Scan all products
    const productsRes = await client.send(new ScanCommand({ TableName: PRODUCTS_TABLE }));
    const rawProducts = productsRes.Items ?? [];

    // 2. Convert DynamoDB format to JS objects
    const products = rawProducts.map((item) => unmarshall(item));

    // 3. For each product, get stock count from Stock table
    const enrichedProducts = await Promise.all(
      products.map(async (product) => {
        const stockRes = await client.send(
          new GetItemCommand({
            TableName: STOCK_TABLE,
            Key: {
              product_id: { S: product.id },
            },
          })
        );

        const stock = stockRes.Item ? unmarshall(stockRes.Item) : { count: 0 };

        return {
          ...product,
          count: stock.count ?? 0,
        };
      })
    );

    return {
      headers: {
        'Access-Control-Allow-Origin': isValidOrigin ? origin : '',
      },
      statusCode: 200,
      body: JSON.stringify(enrichedProducts),
    };
  } catch (error) {
    console.error("Error fetching products:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Failed to fetch products" }),
    };
  }
};