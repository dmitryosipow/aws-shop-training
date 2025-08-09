import { DynamoDBClient, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import { allowedOrigins } from '../product-service-stack';

const client = new DynamoDBClient({ region: process.env.AWS_REGION });

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;
const STOCK_TABLE = process.env.STOCK_TABLE!;

export const handler = async (event: any) => {
  const productId = event.pathParameters?.productId;

  const origin = event.headers?.origin || '';
  const isValidOrigin = allowedOrigins.includes(origin);

  const headers = {
    'Access-Control-Allow-Origin': isValidOrigin ? origin : '',
  };

  if (!productId) {
    return {
      headers,
      statusCode: 400,
      body: JSON.stringify({ message: 'Product ID is required' }),
    };
  }

  try {
    // Get product by ID
    const productResult = await client.send(
      new GetItemCommand({
        TableName: PRODUCTS_TABLE,
        Key: { id: { S: productId } },
      })
    );

    if (!productResult.Item) {
      return {
        headers,
        statusCode: 404,
        body: JSON.stringify({ message: 'Product not found' }),
      };
    }

    const product = unmarshall(productResult.Item);

    // Get stock info for that product
    const stockResult = await client.send(
      new GetItemCommand({
        TableName: STOCK_TABLE,
        Key: { product_id: { S: productId } },
      })
    );

    const stock = stockResult.Item ? unmarshall(stockResult.Item) : null;

    const enrichedProduct = {
      ...product,
      count: stock?.count ?? 0,
    };

    return {
      headers,
      statusCode: 200,
      body: JSON.stringify(enrichedProduct),
    };
  } catch (err) {
    console.error('Error fetching product:', err);
    return {
      headers,
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
