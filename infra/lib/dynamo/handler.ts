import { Handler } from 'aws-lambda';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const dynamoDB = new DynamoDBClient({ region: process.env.AWS_REGION });

const productsTableName = process.env.PRODUCTS_TABLE as string;
const stockTableName = process.env.STOCK_TABLE as string;

// Mock product data generator
const generateMockProduct = () => {
  const id = uuidv4();
  return {
    id,
    title: `Product ${Math.floor(Math.random() * 1000)}`,
    description: 'Sample product description',
    price: Math.floor(Math.random() * 100) + 1,
    stockCount: Math.floor(Math.random() * 50) + 1,
  };
};

export const addMockData: Handler = async () => {
  const productsToCreate = 10; // how many mock products

  try {
    for (let i = 0; i < productsToCreate; i++) {
      const product = generateMockProduct();

      // Insert into Products table
      const productCommand = new PutItemCommand({
        TableName: productsTableName,
        Item: {
          id: { S: product.id },
          title: { S: product.title },
          description: { S: product.description },
          price: { N: product.price.toString() },
        },
      });

      // Insert into Stock table
      const stockCommand = new PutItemCommand({
        TableName: stockTableName,
        Item: {
          product_id: { S: product.id },
          count: { N: product.stockCount.toString() },
        },
      });

      await dynamoDB.send(productCommand);
      await dynamoDB.send(stockCommand);

      console.log(`Inserted product ${product.title} with stock ${product.stockCount}`);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Mock data inserted successfully' }),
    };
  } catch (error) {
    console.error('Error inserting mock data:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Error inserting mock data' }),
    };
  }
};
