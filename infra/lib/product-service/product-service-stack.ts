// Filename: product-service-stack.ts
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cdk from 'aws-cdk-lib';
import * as path from 'path';
import { Construct } from 'constructs';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { aws_dynamodb } from "aws-cdk-lib";

export const allowedOrigins = ['https://d1dlwdlb1zfoey.cloudfront.net'];

interface ProductServiceStackProps extends cdk.StackProps {
  productsTable: aws_dynamodb.ITable;
  stockTable: aws_dynamodb.ITable;
}

export class ProductServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ProductServiceStackProps) {
    super(scope, id, props);

    const { productsTable, stockTable } = props;

    // Lambda function for listing products
    const listProductsLambda = new NodejsFunction(this, 'ListProductsFunction', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      entry: path.join(__dirname, 'lambdas/listProducts.ts'),
      environment: {
        PRODUCTS_TABLE: 'Products',
        STOCK_TABLE: 'Stock',
      },
    });

    // Lambda function for getting a product by ID
    const getProductLambda = new NodejsFunction(this, 'GetProductFunction', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      entry: path.join(__dirname, 'lambdas/getProductById.ts'),
      environment: {
        PRODUCTS_TABLE: 'Products',
        STOCK_TABLE: 'Stock',
      },
    });

    // Lambda function for getting a product by ID
    const createProductLambda = new NodejsFunction(this, 'CreateProductFunction', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      entry: path.join(__dirname, 'lambdas/createProduct.ts'),
      environment: {
        PRODUCTS_TABLE: 'Products',
        STOCK_TABLE: 'Stock',
      },
    });

    // API Gateway
    const api = new apigateway.RestApi(this, 'ProductServiceApi', {
      restApiName: 'Product Service API Gateway',
      description: 'This API serves product service Lambda functions.',
    });

    // /products resource
    const productsResource = api.root.addResource('products');
    productsResource.addMethod('GET', new apigateway.LambdaIntegration(listProductsLambda));

    productsResource.addMethod('POST', new apigateway.LambdaIntegration(createProductLambda));

    // /products/{productId} resource
    const productByIdResource = productsResource.addResource('{productId}');
    productByIdResource.addMethod('GET', new apigateway.LambdaIntegration(getProductLambda));

    productsTable.grantReadData(listProductsLambda);
    stockTable.grantReadData(listProductsLambda);
    productsTable.grantReadData(getProductLambda);
    stockTable.grantReadData(getProductLambda);
    productsTable.grantWriteData(createProductLambda);
    stockTable.grantWriteData(createProductLambda);

    // Enable CORS for preflight OPTIONS requests
    productsResource.addCorsPreflight({
      allowOrigins: allowedOrigins,
      allowMethods: ['GET', 'POST'],
    });

    productByIdResource.addCorsPreflight({
      allowOrigins: allowedOrigins,
      allowMethods: ['GET'],
    });
  }
}