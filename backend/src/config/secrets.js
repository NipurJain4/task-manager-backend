const AWS = require('aws-sdk');

// Configure AWS SDK
const ssm = new AWS.SSM({
  region: process.env.AWS_REGION || 'us-east-1'
});

/**
 * Get parameter from AWS Systems Manager Parameter Store
 */
async function getParameter(parameterName, decrypt = true) {
  try {
    const params = {
      Name: parameterName,
      WithDecryption: decrypt
    };
    
    const result = await ssm.getParameter(params).promise();
    return result.Parameter.Value;
  } catch (error) {
    console.error(`Error fetching parameter ${parameterName}:`, error.message);
    throw error;
  }
}

/**
 * Get multiple parameters at once
 */
async function getParameters(parameterNames) {
  try {
    const params = {
      Names: parameterNames,
      WithDecryption: true
    };
    
    const result = await ssm.getParameters(params).promise();
    const parameters = {};
    
    result.Parameters.forEach(param => {
      const key = param.Name.split('/').pop(); // Get last part of parameter name
      parameters[key] = param.Value;
    });
    
    return parameters;
  } catch (error) {
    console.error('Error fetching parameters:', error.message);
    throw error;
  }
}

/**
 * Load configuration based on environment
 */
async function loadConfig() {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    console.log('🔐 Loading production secrets from AWS Parameter Store...');
    
    try {
      // Define parameter paths
      const parameterNames = [
        '/taskflow/prod/DB_HOST',
        '/taskflow/prod/DB_PORT',
        '/taskflow/prod/DB_NAME',
        '/taskflow/prod/DB_USER',
        '/taskflow/prod/DB_PASSWORD',
        '/taskflow/prod/JWT_SECRET',
        '/taskflow/prod/FRONTEND_URL'
      ];
      
      const secrets = await getParameters(parameterNames);
      
      // Set environment variables
      process.env.DB_HOST = secrets.DB_HOST;
      process.env.DB_PORT = secrets.DB_PORT;
      process.env.DB_NAME = secrets.DB_NAME;
      process.env.DB_USER = secrets.DB_USER;
      process.env.DB_PASSWORD = secrets.DB_PASSWORD;
      process.env.JWT_SECRET = secrets.JWT_SECRET;
      process.env.FRONTEND_URL = secrets.FRONTEND_URL;
      
      console.log('✅ Production secrets loaded successfully');
      return secrets;
    } catch (error) {
      console.error('❌ Failed to load production secrets:', error.message);
      console.log('📝 Falling back to environment variables...');
    }
  } else {
    console.log('🔧 Development mode: Using local .env file');
  }
  
  return null;
}

module.exports = {
  getParameter,
  getParameters,
  loadConfig
};
