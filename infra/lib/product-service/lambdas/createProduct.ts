import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import * as Yup from "yup";
import { marshall } from "@aws-sdk/util-dynamodb";
import { v4 as uuidv4 } from "uuid";
import * as yup from "yup";
import { ProductSchema } from "./mockProducts";

// Reuse these from your stack
const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;
const STOCK_TABLE = process.env.STOCK_TABLE!;
const allowedOrigins = ['https://d1dlwdlb1zfoey.cloudfront.net'];

const client = new DynamoDBClient({});

const CreateProductSchema = ProductSchema.shape({
  count: Yup.number().integer().min(0).required(),
});

export const handler = async (event: any) => {
  const origin = event.headers?.origin || '';
  const isValidOrigin = allowedOrigins.includes(origin);

  const headers = {
    'Access-Control-Allow-Origin': isValidOrigin ? origin : '',
    'Access-Control-Allow-Credentials': true,
    'Access-Control-Allow-Headers': '*',
  };

  try {
    const body = JSON.parse(event.body);

    // Validate input
    const validData = await CreateProductSchema.validate(body, { abortEarly: false });

    const { title, description, price, count } = validData;
    const productId = uuidv4();

    // Write to Products table
    await client.send(new PutItemCommand({
      TableName: PRODUCTS_TABLE,
      Item: marshall({
        id: productId,
        title,
        description,
        price,
      }),
    }));

    // Write to Stock table
    await client.send(new PutItemCommand({
      TableName: STOCK_TABLE,
      Item: marshall({
        product_id: productId,
        count,
      }),
    }));

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: "Product created successfully",
        product: {
          id: productId,
          title,
          description,
          price,
          count,
        },
      }),
    };
  } catch (error: any) {
    console.error("Error:", error);

    const errorMessage = error.errors ? error.errors : "Internal server error";

    return {
      statusCode: error.name === "ValidationError" ? 400 : 500,
      headers,
      body: JSON.stringify({
        message: error.name === "ValidationError" ? "Validation failed" : "Server error",
        errors: errorMessage,
      }),
    };
  }
};
