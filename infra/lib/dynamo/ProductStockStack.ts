import { Stack, StackProps, Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { join } from "path";
import * as cdk from "aws-cdk-lib";

export class ProductStockStack extends Stack {
  public readonly productsTable: dynamodb.Table;
  public readonly stockTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Products Table
    this.productsTable = new dynamodb.Table(this, "ProductsTable", {
      tableName: "Products",
      partitionKey: {
        name: "id",
        type: dynamodb.AttributeType.STRING,
      },
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // Stock Table
    this.stockTable = new dynamodb.Table(this, "StockTable", {
      tableName: "Stock",
      partitionKey: {
        name: "product_id",
        type: dynamodb.AttributeType.STRING,
      },
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    const mockDataLambda = new NodejsFunction(this, 'lambda-function', {
      runtime: lambda.Runtime.NODEJS_20_X,
      entry: join(__dirname, 'handler.ts'),
      handler: 'addMockData',
      memorySize: 1024,
      timeout: cdk.Duration.seconds(5),
      environment: {
        PRODUCTS_TABLE: 'Products',
        STOCK_TABLE: 'Stock',
      }
    });

    this.productsTable.grantWriteData(mockDataLambda);
    this.stockTable.grantWriteData(mockDataLambda);
  }
}
