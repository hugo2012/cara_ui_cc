sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Fragment",
	'sap/m/MessagePopover',
	'sap/m/MessageItem',
	"sap/m/MessageToast",
	'sap/m/Link',
	'sap/ui/export/Spreadsheet',
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/ui/table/RowAction",
	"sap/ui/table/RowActionItem",
	"sap/m/MessageBox",
	"../modules/Base",
	"../modules/DataTracking",
	"sap/viz/ui5/controls/VizTooltip",
   "sap/viz/ui5/format/ChartFormatter",
   "sap/viz/ui5/api/env/Format"
	// "../../controls/sheetjs/xlsx",
], function (Controller, JSONModel, Filter, FilterOperator, Fragment, MessagePopover, MessageItem, MessageToast, Link,
	Spreadsheet, Dialog, Button, RowAction, RowActionItem, MessageBox, Base, DataTracking, VizTooltip, ChartFormatter, Format) {
	"use strict";

	var oMessagePopover;

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.view.captureScope.Detail", {
		oRolloutProjectContext: null, // Context contain all information about related info about project,
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getView().getModel("tableModel").getProperty("/tableData")
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},
		onInit: function () {
			Base.prototype.onInit.apply(this);
			Format.numericFormatter(ChartFormatter.getInstance());
			this.formatPattern = ChartFormatter.DefaultPattern;

			this.oIconTabBar = this.byId("iconTabBar");
			this.oDetailViewController = this.byId("rolloutMappingDetail") && this.byId("rolloutMappingDetail").getController();
			this.getOwnerComponent().setModel(new JSONModel({
				processingMappingScreenRatio: "50%"
			}), "congfigurationReportDetailModel");
			this.getView().setModel(new JSONModel({
				"iconTabBarItem": []
			}), "uiDisplayModel");

			this.getView().setModel(new JSONModel({
				"showPopOverButton" : false
			}), "descriptionModel");
			this.getView().setModel(new JSONModel({}), "selectionModel");

			this.getView().setModel(new JSONModel({}), "tableModel");

			this.getView().setModel(new JSONModel({}), "displayModel");

		   this.getView().setModel(new JSONModel({}), "uploadModel");
		   
		   this.getView().setModel(new JSONModel({
				"selectedProcessTbl": ""
			}), "SelectionDetailsModel");
			
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();
			this.oRouter.getRoute("CaptureScope-detail").attachPatternMatched(this.onObjectMatched, this);
		},
		
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.getModel("displayModel").setData({
				displayMode : true,
				countPendingChange: 0,
			})
		},

		onObjectMatched: function (oEvent) {
			this.byId("idIconTabBar").setSelectedKey("summary");
			var oArg = oEvent.getParameter("arguments");
			if (!oArg || !oArg["?query"]) {
				return
			} 
			let selectedProjectId = oArg["?query"].projectId;
			this.getService().getAllRolloutProject().then(
				function (aData) {
					// Unique project , plant
					aData = aData.filter((oItem) => oItem.Projid === selectedProjectId).reverse();
					let mCheckMap = {};
					let aFilteredData = aData.reduce(function (aSum, oData) {
						let sKey = oData.GbId + oData.Legal + oData.Cocode + oData.R3cocode 
						+ oData.Plant + oData.R3plant;

						if (!mCheckMap[sKey]){
							aSum.push(oData);
							mCheckMap[sKey] = true;
						}

						return aSum;
					}, []);
				
					this._initPlantFiter(aFilteredData);
				}.bind(this))

		},

		onUploadBtnPress: function (oEvent) {
			var oView = this.getView();
			let that = this;
			that.fileUploader._initUploadDialog.call(that);
			if (!this.byId("scopeUploadFileUploadDialog")) {
				// set the view to busy state
				oView.setBusy(true);
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ScopeUploadFileUploader",
					controller: that
				}).then(function (oDialog) {
					// remove the busy state
					oView.setBusy(false);
					// connect dialog to the root view of this component (models, lifecycle)
					oView.addDependent(oDialog);
					oDialog.open();
					that.byId("idFileUploader").clear();
				});
			} else {
				that.byId("scopeUploadFileUploadDialog").open();
				that.byId("idFileUploader").clear();
			

			}

		},

		summaryTab: {
			fillSummaryTab: function () {
				let that = this;
				let {
					Projid,
					Legal,
					Cocode,
					Plant,
					Template
				} = this.getView().getModel("selectionModel").getProperty("/");
				that.setBusy(true);
				that.getService().getTableScopeData(Projid, Legal, Cocode, Plant, Template).then((aData) => {
					let mStatisticData = {};
					let iTotalIncope = 0;
					aData.forEach((oData) => {
						if (!mStatisticData[oData.Bmsprocess]) {
							mStatisticData[oData.Bmsprocess] = {
								totalInscope: 0,
								totalNotInscope: 0
							}
						}
						if (!oData.Rollout){
							mStatisticData[oData.Bmsprocess].totalNotInscope = mStatisticData[oData.Bmsprocess].totalNotInscope + 1;
						} else{
							mStatisticData[oData.Bmsprocess].totalInscope = mStatisticData[oData.Bmsprocess].totalInscope + 1;
						}
						iTotalIncope++;
							
					});
					this.totalCount = iTotalIncope;
					let aChartData = Object.entries(mStatisticData).map(([key, value])=> Object.assign({ processTable: key}, value));
					let oVizFrame = that.byId("idVizFrame");
					oVizFrame.setVizProperties({
						title: {
						   text: `Total No. of L3V's = ${iTotalIncope}`
						},
						plotArea : {
							colorPalette: ['#19A979','#D3D3D3'],
							drawingEffect: "glossy",
							dataLabel : { visible : false}
						},
						categoryAxis: {
							title: {
								visible: false,
								 text: "Process Table(s)"
							}
						},
						valueAxis: {
							title: {
								visible: true,
								 text: "L3V Processes"
							}
						},
					   interaction: {
						  hover: {
							 color: "darken"
						  }
					   },
					   tooltip: {
						  background: {
							 borderColor: "#19A979"
						  }
					   }
					})
									   
					that.getView().setModel(new JSONModel({
						chartData: aChartData
					}), "chartModel");
					
				})
				.finally(()=>{
					that.setBusy(false);
					var oTooltip = new VizTooltip({});
				   oTooltip.connect(that.byId("idVizFrame").getVizUid());
				   oTooltip.setFormatString(that.formatPattern.STANDARDFLOAT);
				})

			},
		},
		workflowTab: {
			fillWfUser: function (oEvent){
				let {
					Projid,
					Cocode,
					Plant
				} = this.getView().getModel("selectionModel").getProperty("/");
				let sSelectedProcessTable = oEvent.getSource().getSelectedKey().split("_")[0];
				this.getService().getAllUser(Projid, Cocode, Plant, sSelectedProcessTable, "").then(
					function (aData) {	
						this.getModel("descriptionModel").setProperty("/userList", aData);
					}.bind(this))		
			},
			triggerWf: function (oEvent) {
				let that = this;
				let sMailAddress = oEvent.getParameter("item").getBindingContext("descriptionModel").getObject().Emailid;
				let sSelectedProcessTable = that.getModel("selectionModel").getProperty("/triggerWfSelectedProcessTable");
				let {
					Projid,
					Legal,
					Cocode,
					Plant
				} = this.getView().getModel("selectionModel").getProperty("/");				
				var desModel = this.getModel("descriptionModel");
				that.setBusy(true);
				that.getService().getTableScopeData(Projid, Legal, Cocode, Plant, sSelectedProcessTable)
				.then((aData) => {
					let aPromiseUpdateData = aData.map((oData) => {
							return this.getService().updateWorkflow(oData, {
								Notetriggered: true
							});
					});
					
					return Promise.all(aPromiseUpdateData);
			   })
			   .then(() => {
					MessageBox.success("Trigger successed");
				   var sMsg = "Dear Approver, Question is waiting for response from you ." +
					   "%0D%0A%0D%0A" +
					   "Please the below Links to provide details:- %0D%0A %0D%0A On-premise(D8R): " +
					   "https://rb3d8ra0.server.bosch.com:44356/sap/bc/ui5_ui5/rbf0/cara_ui_cc/index.html/QuestionResSelection?sap-client=011" +
					   "     %0D%0A %0D%0A " +
					   "Best Regards, %0D%0A" +
					   "Team CVA: #LikeABosch";
				   var mSub = '&subject=' + 'Question is waiting for response';
				   location.href = "mailto:" + sMailAddress + '?cc=' + " " + mSub +
					   '&body=' + sMsg;
				},
				(oError)=>{
					desModel.setProperty("/showPopOverButton", false);
					if(oError?.responseText){
						var aMessageData = JSON.parse(oError.responseText).error.innererror.errordetails;
						this.getModel("descriptionModel").setProperty("/errorList", aMessageData);
						// Process error data						
						desModel.setProperty("/showPopOverButton", true);					
					}
					else{
					}
					/*if(oError.responseText){
						MessageBox.error(JSON.parse(oError.responseText).error.message.value);
					}
					else{
						 MessageBox.error("Some error occured!");
					}*/
				})
				.finally(()=> {
					that.setBusy(false);
				})

			}
		},
		fileUploader: {
			promiseUploadExcelData: function () {
				let that = this;
				return new Promise((resolve, reject) => {

					var oFile = that.getModel("selectionModel").getProperty("/selectedFile");
					var excelData = {};

					if (oFile && window.FileReader) {
						var reader = new FileReader();
						reader.onload = function (e) {

							var data = e.target.result;

							var workbook = XLSX.read(data, {
								type: 'binary'
							});

							var base64old = btoa(workbook);
							workbook.SheetNames.forEach(function (sheetName) {
								excelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
									raw: false
								});
								resolve(excelData);

							}.bind(this));

						}; //function on reader

						reader.onerror = function (ex) {
							reject(ex);
						};
						reader.readAsBinaryString(oFile);

					}
				});
			},
			onFileChange: function (oEvent) {
			   var oFile = oEvent.getParameters("files").files[0];
			   this.getModel("selectionModel").setProperty("/selectedFile", oFile);
		   },
		   onDownloadLog: function (){
				let aLogBunch = this.getModel("uploadModel").getProperty("/uploadMessage");
				const workbook = XLSX.utils.book_new();
				for (let oLogBunch of aLogBunch){
					const headers = ["Plant", "L3VSoldocID", 
						"L3SoldocID", "#Process In Use", "Message"
					]; 
					const worksheetData = [headers, ...oLogBunch.description.map((oItem)=> [
						oItem["Celplant"],
						oItem["Solmanid"],
						oItem["E2edescId"],
						oItem["CelonisNumber"],
						oItem["Message"],

					])];
					
					const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
					// worksheet["!rows"] = [];
					// aRawExportData.forEach((row, i) => {
					// 	const r = {};
					// 	if (row.Level)(worksheet["!rows"][i + 1] = r).level = row.Level;
					// 	if (row.Unit == "px")(worksheet["!rows"][i + 1] = r).hpx = row.Height || 0;
					// 	if (row.Unit == "pt")(worksheet["!rows"][i + 1] = r).hpt = row.Height || 0;
					// 	if (row.Hidden)(worksheet["!rows"][i + 1] = r).hidden = true;
					// });

					XLSX.utils.book_append_sheet(workbook, worksheet, oLogBunch.type);
				
				}

				XLSX.writeFile(workbook, `Celonis_upload_log_${new Date()}.xlsx`);
		   },
		   _initUploadDialog: function (){
			   this.getModel("displayModel").setProperty("/enableUploadButton", false);
			   this.getModel("uploadModel").setProperty("/uploadMessage", []);
			   this.getModel("displayModel").setProperty("/showUploadMessageButton", false);
			   this.getModel("displayModel").setProperty("/displayUploadProgIndicator", false);
			   this.getModel("displayModel").setProperty("/enableCloseSimulationDialog", false);
		   },
			onSimulateBtnPress: function (oEvent) {
				let that = this;
				that.fileUploader._initUploadDialog.call(that);
				that.fileUploader.promiseUploadExcelData.call(that).then((aData) => {
					that.fileUploader.simulateUpload.call(that, aData);
				})
			},
			onUploadBtnPress: function (oEvent) {
				let that = this;
				that.fileUploader._initUploadDialog.call(that);
				that.fileUploader.promiseUploadExcelData.call(that).then((aData) => {
					that.fileUploader.upload.call(that, aData);
				})
			},
			onCloseBtnPress: function (oEvent) {
				let that = this;
				if (that.getModel("displayModel").getProperty("/enableCloseSimulationDialog")){
					MessageBox.confirm("Do you want to exit file upload.", {
						actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
						emphasizedAction: MessageBox.Action.OK,
						onClose: function (sAction) {
							if (sAction === MessageBox.Action.OK){
								that.summaryTab.fillSummaryTab.call(that);
								that.refreshDetailTable();
								that.byId("scopeUploadFileUploadDialog").close();
							}
						},
						dependentOn: that.getView()
					});
				} else {
					this.summaryTab.fillSummaryTab.call(this);
					this.refreshDetailTable();
					this.byId("scopeUploadFileUploadDialog").close();
				}
			},
			upload: function (aData) {
				let that = this;
				let {
					Projid,
					Legal,
					Cocode,
					Plant
				} = that.getView().getModel("selectionModel").getProperty("/");
				let aPayload = aData.map((oData, iIndex) => {
					oData = that.fileUploader._mapExcelData2Payload.call(this, oData);
					oData.Rollout = true;
					oData.Rowno = (iIndex + 1).toString();
					oData.Simulate = false;
					return oData;
				});
				
				let iTotalRecord = aPayload.length;
				let iTotalDone = 0;
				let aMessageData = [];
				that.getService().batchUploadScope(aPayload, 
					function (oRes){
						if (oRes?.__batchResponses[0]?.__changeResponses?.length){
							iTotalDone += oRes.__batchResponses[0].__changeResponses.length;
							let iPercentageDone = Math.floor(iTotalDone * 100 /iTotalRecord);
							
							that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Upload is inprogess: " + iPercentageDone + "%");
							that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", iPercentageDone);
							that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "Information");
							
							for (let oReqRes of oRes.__batchResponses[0].__changeResponses){
								if (oReqRes.data.Msgtype !== ""){
									aMessageData.push(oReqRes.data);
								}
							}
						}
					},
					function (){
						that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Upload is done");
						that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", 100);
						that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "Success");
						that.getModel("displayModel").setProperty("/enableCloseSimulationDialog", false);
						
						if (aMessageData.length > 0) {
							// Process error data
							let aMessagePopoverData = [];
							let mMessageMap = aMessageData.reduce((mSumMap, oMessageData)=> {
								let sType = oMessageData.Msgtype;
								let sCategory = oMessageData.Msgcategory;
								let sMsg = oMessageData.Message;
								
								if (!mSumMap[sType]){
									mSumMap[sType] = {};
								}
								if (!mSumMap[sType][sCategory]){
									mSumMap[sType][sCategory] = [];
								}
								
								mSumMap[sType][sCategory].push(oMessageData);
								return mSumMap;
							}, {});
							
							for (let [sType, mCategoryMessageMap] of Object.entries(mMessageMap)){
								for (let [sCategory, aMessage] of Object.entries(mCategoryMessageMap)){
									aMessagePopoverData.push({
										type: that.fileUploader.fTypeFormatter(sType),
									   title: sCategory,
									   active: false,
									   description: aMessage,
									   subtitle: aMessage.length + "  " + sCategory,
									   counter: aMessage.length
									})
								}
							}
							
							setTimeout(function () {
							that.fileUploader._showUploadMessage.call(that, aMessagePopoverData);
							that.getModel("displayModel").setProperty("/showUploadMessageButton", true);
							}, 2000);
						} 
						let bHasError = aMessageData.find(({Msgtype}) => Msgtype === "E");
						
						setTimeout(function () {
						   if (bHasError){
								MessageBox.error("Upload done with some errors");
							}
							else {
								that.getModel("displayModel").setProperty("/enableUploadButton", true);
								MessageBox.success("Upload success");
							}
					   }, 2000);
					
					}
				);
				
				that.getModel("displayModel").setProperty("/displayUploadProgIndicator", true);
				that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Preparing upload");
				that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", 0);
				that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "None");
				
				
			},
			simulateUpload: function (aData) {
				let that = this;
				let {
					Projid,
					Legal,
					Cocode,
					Plant
				} = that.getView().getModel("selectionModel").getProperty("/");
				let aPayload = aData.map((oData, iIndex) => {
					oData = that.fileUploader._mapExcelData2Payload.call(this, oData);
					oData.Simulate = true;
					oData.Rollout = true;
					oData.Rowno = (iIndex + 1).toString();
					return oData;
				});
				
				let iTotalRecord = aPayload.length;
				let iTotalDone = 0;
				let aMessageData = [];
				that.getService().batchUploadScope(aPayload, 
					function (oRes){
						if (oRes?.__batchResponses[0]?.__changeResponses?.length){
							iTotalDone += oRes.__batchResponses[0].__changeResponses.length;
							let iPercentageDone = Math.floor(iTotalDone * 100 /iTotalRecord);
							
							that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Simulation is inprogess: " + iPercentageDone + "%");
							that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", iPercentageDone);
							that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "Information");
							
							for (let oReqRes of oRes.__batchResponses[0].__changeResponses){
								if (oReqRes.data.Msgtype !== ""){
									aMessageData.push(oReqRes.data);
								}
							}
						}
					},
					function (){
						that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Simulation is done");
						that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", 100);
						that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "Success");
						that.getModel("displayModel").setProperty("/enableCloseSimulationDialog", true);
						
						
						if (aMessageData.length > 0) {
							// Process error data
							let aMessagePopoverData = [];
							let mMessageMap = aMessageData.reduce((mSumMap, oMessageData)=> {
								let sType = oMessageData.Msgtype;
								let sCategory = oMessageData.Msgcategory;
								let sMsg = oMessageData.Message;
								
								if (!mSumMap[sType]){
									mSumMap[sType] = {};
								}
								if (!mSumMap[sType][sCategory]){
									mSumMap[sType][sCategory] = [];
								}
								
								mSumMap[sType][sCategory].push(oMessageData);
								return mSumMap;
							}, {});
							
							for (let [sType, mCategoryMessageMap] of Object.entries(mMessageMap)){
								for (let [sCategory, aMessage] of Object.entries(mCategoryMessageMap)){
									aMessagePopoverData.push({
										type: that.fileUploader.fTypeFormatter(sType),
									   title: sCategory,
									   active: false,
									   description: aMessage,
									   subtitle: aMessage.length + "  " + sCategory,
									   counter: aMessage.length
									})
								}
							}
							
							setTimeout(function () {
							that.fileUploader._showUploadMessage.call(that, aMessagePopoverData);
								that.getModel("displayModel").setProperty("/showUploadMessageButton", true);
							}, 2000);
						} 
						let bHasError = aMessageData.find(({Msgtype}) => Msgtype === "E");
						
						setTimeout(function () {
							if (bHasError){
								MessageBox.error("Simulation done with some errors");
							}
							else {
								that.getModel("displayModel").setProperty("/enableUploadButton", true);
								MessageBox.success("Simulation success");
							}
						}, 2000);
					}
				);
				
				that.getModel("displayModel").setProperty("/displayUploadProgIndicator", true);
				that.getModel("displayModel").setProperty("/uploadProgIndicatorDisplayValue", "Preparing simulation");
				that.getModel("displayModel").setProperty("/uploadProgIndicatorPercentValue", 0);
				that.getModel("displayModel").setProperty("/uploadProgIndicatorState", "None");
			},
			_mapExcelData2Payload: function (oData) {
				let {Projid, Legal, Plant, Cocode} = this.getView().getModel("selectionModel").getProperty("/");
				return {
					Projid: Projid,
					Cocode: Cocode,
					Legal: Legal,
					Celplant: oData["Plant"],
					Plant: Plant,
					Solmanid: oData["L3VSoldocID"],
					E2edescId: oData["L3SoldocID"],
					Rollout: oData["In Scope/Relevant"],
					Status: oData["DEV_STATUS"],
					Link: oData["LINK"],
					CelonisNumber: oData["#Process In Use"]
				}
			},
			
			fTypeFormatter: function (sType ){
					switch(sType){
						case "S" : {
							return sap.ui.core.MessageType.Success;
						}
						case "I" : {
							return sap.ui.core.MessageType.Information;
						}
						case "E" : {
							return sap.ui.core.MessageType.Error;
						}
					}
			},
			_showUploadMessage: function (aError) {
				var oLink = new Link({
					text: "Show more information",
					href: "http://sap.com",
					target: "_blank"
				});
				
				
				let fDesFormatter = function (aLogData){
					let sDes = "<ul>"
						+ aLogData.map((oLog) => "<li>" +  oLog.Message + "</li>").join("")
					+ "</ul>";
					
					return sDes;
				};

				var oMessageTemplate = new MessageItem({
					type: '{uploadModel>type}',
					title: '{uploadModel>title}',
					activeTitle: "{uploadModel>active}",
					description: {
						path: 'uploadModel>description',
						formatter: fDesFormatter
					},
					markupDescription: true,
					subtitle: '{uploadModel>subtitle}',
					counter: '{uploadModel>counter}'
				});

				oMessagePopover = new MessagePopover({
					items: {
						path: 'uploadModel>/uploadMessage',
						template: oMessageTemplate
					},
					activeTitlePress: function () {
						MessageToast.show('Active title is pressed');
					}
				});
				this.getModel("uploadModel").setProperty("/uploadMessage", aError);
				this.byId("messagePopoverBtn").addDependent(oMessagePopover);
			},

		},
		
		
		buttonTypeFormatter: function (aData) {
			var sHighestSeverityIcon;
			var aMessages = aData || [];

			aMessages.forEach(function (sMessage) {
				switch (sMessage.type) {
				case "Error":
					sHighestSeverityIcon = "Negative";
					break;
				case "Warning":
					sHighestSeverityIcon = sHighestSeverityIcon !== "Negative" ? "Critical" : sHighestSeverityIcon;
					break;
				case "Success":
					sHighestSeverityIcon = sHighestSeverityIcon !== "Negative" && sHighestSeverityIcon !== "Critical" ? "Success" :
						sHighestSeverityIcon;
					break;
				default:
					sHighestSeverityIcon = !sHighestSeverityIcon ? "Neutral" : sHighestSeverityIcon;
					break;
				}
			});

			return sHighestSeverityIcon;
		},

		// Display the number of messages with the highest severity
		highestSeverityMessages: function (aData) {

			var aData = aData || [];
			var sHighestSeverityIconType = this.buttonTypeFormatter(aData);
			var sHighestSeverityMessageType;

			switch (sHighestSeverityIconType) {
			case "Negative":
				sHighestSeverityMessageType = "Error";
				break;
			case "Critical":
				sHighestSeverityMessageType = "Warning";
				break;
			case "Success":
				sHighestSeverityMessageType = "Success";
				break;
			default:
				sHighestSeverityMessageType = !sHighestSeverityMessageType ? "Information" : sHighestSeverityMessageType;
				break;
			}

			return aData.reduce(function (iNumberOfMessages, oMessageItem) {
				return oMessageItem.type === sHighestSeverityMessageType ? ++iNumberOfMessages : iNumberOfMessages;
			}.bind(this), 0);
		},

		// Set the button icon according to the message with the highest severity
		buttonIconFormatter: function (aData) {
			var sIcon;
			var aMessages = aData || [];

			aMessages.forEach(function (sMessage) {
				switch (sMessage.type) {
				case "Error":
					sIcon = "sap-icon://error";
					break;
				case "Warning":
					sIcon = sIcon !== "sap-icon://error" ? "sap-icon://alert" : sIcon;
					break;
				case "Success":
					sIcon = sIcon !== "sap-icon://error" && sIcon !== "sap-icon://alert" ? "sap-icon://sys-enter-2" : sIcon;
					break;
				default:
					sIcon = !sIcon ? "sap-icon://information" : sIcon;
					break;
				}
			});

			return sIcon;
		},

		remarkValueStateTextFormatter: function (bIsInscopeChanged, sRemarks){
			if (bIsInscopeChanged && !sRemarks) {
				return "Remarks is required when changing inscope";
			} else {
				return ""
			}
		},

		remarkValueStateFormatter: function (bIsInscopeChanged, sRemarks){
			if (bIsInscopeChanged && !sRemarks) {
				return sap.ui.core.ValueState.Error;
			} else {
				return sap.ui.core.ValueState.None
			}
		},

		handleMessagePopoverPress: function (oEvent) {
			oMessagePopover.toggle(oEvent.getSource());
		},

		_initPlantFiter: function (aProjectPlantSet) {
			this.getView().getModel("descriptionModel").setProperty("/plantSet", aProjectPlantSet);
			this.getView().getModel("descriptionModel").setProperty("/Plant", aProjectPlantSet[0].Plant);
			this.aProjectPlant = aProjectPlantSet;
			this.byId("plantCb").fireSelectionChange({
				selectedItem: this.byId("plantCb").getItemByKey(aProjectPlantSet[0].Plant)
			})
		},
		
		handleFilterByProcTbl: function(oEvent){
			var selectedProcTbl = oEvent.getSource().getSelectedItem().getKey();
			this.fillDetailTable(selectedProcTbl);
		}, 
		
		handleBlankTime: function(sValue){
			if(sValue === "12:00:00 AM" || sValue === null){
				return " ";
			}
			else{
				return sValue;
			}
		}, 

		onPlantCbSelectionChange: function (oEvent) {
			let iIndex = oEvent.getSource().indexOfItem(oEvent.getParameter("selectedItem"));
			this.getView().getModel("selectionModel").setProperty("/", this.aProjectPlant[iIndex]);
			this.summaryTab.fillSummaryTab.call(this);
			if (this.byId("idIconTabBar").getSelectedKey() === "detail"){
				this.refreshDetailTable();
			}
			// this.fillDetailTable.call(this);
			this.onClear();//clear all filters if any applied
		},
		
		onIconTabBarSelect: function (oEvent){
			if (oEvent.getParameter("key") === "detail"){
				this.refreshDetailTable();
			}
		},
		
		onVizFrameSelectData: function (oEvent){
			let iDataIndex  = oEvent.getParameter("data")[0].data["_context_row_number"];
			let { path, model} = oEvent.getSource().getDataset().getBindingInfo("data");
			let oSelectedContext = this.getModel(model).getProperty(path)[iDataIndex];
			let sSelectedProcessTable = oSelectedContext.processTable;
			this.getView().getModel("SelectionDetailsModel").setProperty("/selectedProcessTbl", sSelectedProcessTable);
			this.fillDetailTable(sSelectedProcessTable);
			this.byId("idIconTabBar").setSelectedKey("detail");
			// this.chArr = [];
		},
		
		fillDetailTable: function (sBmsprocess){
			this.getModel("displayModel").setProperty("/countPendingChange", 0);
			this.getOwnerComponent().getModel("ScopeUpload").resetChanges();
			let that = this,
				oModel = that.getView().getModel("tableModel");
			let {Projid, Legal, Cocode, Plant, Template} = that.getView().getModel("selectionModel").getProperty("/");
			that.setBusy(true);
			this.getService().getTableScopeData(Projid, Legal, Cocode, Plant, Template, sBmsprocess).then((aData)=> {
				// aData.forEach(ele => ele.scpEnbl = false);
				oModel.setProperty("/tableData", aData);
			}).finally(()=>{
				that.setBusy(false);
				that.dataTracking.setBeforeChangePoint(that);
			})
		},
		


		onTabBarSelect: function (oEvent) {
			let sKey = oEvent.getParameter("key");
			if (sKey == "navback") {
				this.navTo("CaptureScopeView");
			} else {
				this._createDetailView(this.oRolloutProjectContext);
			}
		},

		// onNavBack: function () {
		// 	this.navTo("MapProcessToRolloutEntity");
		// },

		onRowSelectionChange: function (event) {
			if (event.getSource().getSelectedIndices().length > 0) {
				this.getView().byId("idDetEditBtn").setEnabled(true);
				this.getView().byId("idDetSaveBtn").setEnabled(true);
			} else {
				this.getView().byId("idDetEditBtn").setEnabled(false);
				this.getView().byId("idDetSaveBtn").setEnabled(false);
			}
			this._scopeToggle(false);
		},
		onEditBtnPressed: function (oEvent) {
			//this._scopeToggle(true);
			var btnDec =   oEvent.getParameter("pressed"),
				oTable = this.byId("idCelDetTable"),
				oModel = oTable.getModel("tableModel"),
				aData = oModel.getData(),
				tabData = aData.tableData,
				ele;
			var bIsUploaded = false;
			for(var i in tabData) {
			  if(tabData[i].UploadedOn) bIsUploaded = true;
			}
			if(!bIsUploaded) {
				MessageBox.error("Please upload celonis scope upload file, before making changes");
				return;
			}
			this.getModel("displayModel").setProperty("/displayMode", !btnDec)
		},
		_scopeToggle: function (flag) {
			var oTable = this.byId("idCelDetTable");
			var selectedItems = oTable.getSelectedIndices();
			selectedItems.forEach(function (index) {
				var context = oTable.getContextByIndex(index);
				var path = context.getPath();
				context.getModel().setProperty(path + "/scopeEdit", flag);
			});
		},
		refreshDetailTable: function (){
			let selProcessTbl = this.getView().getModel("SelectionDetailsModel").getProperty("/selectedProcessTbl");
			this.fillDetailTable(selProcessTbl);
		},
		onSaveBtnPressed: function (oEvent) {
			// Perform data check
			let oPendingChanges = this.getOwnerComponent().getModel("ScopeUpload").getPendingChanges();
			for (let sKey in oPendingChanges){
				// Check if inscope in changed, remarks shouldn't be empty
				if (oPendingChanges[sKey] && ("Rollout" in oPendingChanges[sKey]) && !this.getOwnerComponent().getModel("ScopeUpload").getProperty("/" + sKey +"/Remarks")){
					MessageBox.error("Some data isn't valid");
					return;
				}
			}

			this.getOwnerComponent().getModel("ScopeUpload").submitChanges({
				success:function(oData){
					
					let sErrorMessage = null;
					for (let oBatchRes of oData.__batchResponses){
						if (oBatchRes?.response?.statusCode && !["200", "204"].includes(oBatchRes?.response?.statusCode)){
							sErrorMessage =  JSON.parse(oBatchRes?.response?.body)?.error?.message?.value;					}
					}

					if (!sErrorMessage){
						MessageBox.success("Scope(s) saved success");
					} else {
						MessageBox.error(sErrorMessage);
					}


					this.refreshDetailTable();
				
				}.bind(this),
				error: function (oError){
					MessageBox.error(oError.message);
				}
			})
		},
		onCancelBtnPressed: function (oEvent){
			this.refreshDetailTable();
		},
		onScopeCheck: function (oEvent) {
			let sKey = this.getOwnerComponent().getModel("ScopeUpload").createKey("celonis_uplSet", oEvent.getSource().getParent().getBindingContext("tableModel").getObject());
			this.getOwnerComponent().getModel("ScopeUpload").setProperty("/" + sKey + "/Rollout", oEvent.getParameter("state"));
			let oPendingChanges = this.getOwnerComponent().getModel("ScopeUpload").getPendingChanges();
			let iCountPendingChange = Object.keys(oPendingChanges).length;
			this.getModel("displayModel").setProperty("/countPendingChange", iCountPendingChange);

			// Check if inscope in changed, mark it
			if (oPendingChanges[sKey] && ("Rollout" in oPendingChanges[sKey])){
				let sPath = oEvent.getSource().getParent().getRowBindingContext().getPath();
				let oModel = oEvent.getSource().getParent().getRowBindingContext().getModel();
				oModel.setProperty(sPath + "/isRolloutChanged", true)
			} else {
				let sPath = oEvent.getSource().getParent().getRowBindingContext().getPath();
				let oModel = oEvent.getSource().getParent().getRowBindingContext().getModel();
				oModel.setProperty(sPath + "/isRolloutChanged", false)
			}
		},
		onInputSubmit: function (oEvent){
			let sValue = oEvent.getParameter("value");
			let sKey = this.getOwnerComponent().getModel("ScopeUpload").createKey("celonis_uplSet", oEvent.getSource().getParent().getBindingContext("tableModel").getObject());
			this.getOwnerComponent().getModel("ScopeUpload").setProperty("/" + sKey + "/Remarks", sValue);
			let iCountPendingChange = Object.keys(this.getOwnerComponent().getModel("ScopeUpload").getPendingChanges()).length;
			this.getModel("displayModel").setProperty("/countPendingChange", iCountPendingChange);
		},

		trimBms: function(bms){
			if(!bms) return;
			return bms.split('_')[0];
		},
		detBms: function(bms){
			if(!bms) return;
			return bms.split('_')[1];
		},
	   onClear: function () {
		   var oTable = this.getView().byId("idCelDetTable"), iTotalCols = oTable.getColumns().length, 
			   oBinding = oTable.getBinding("rows");
		   oBinding.filter([]);
		   for(var iColCounter=0;iColCounter<iTotalCols;iColCounter++) {
			   oTable.getColumns()[iColCounter].setFilterValue("");
			   oTable.getColumns()[iColCounter].setFiltered(false);
		   } 
	   },
		detIcon: function(upd){
			if(!upd) return;
			switch (upd) {
		   case "Manual":
			   return "./img/user.png";
		   case "Celonis":
			   return "./img/celoni.png";
		   default:
			   return "";
			}
		},
		detUsr: function(usr){
			if(!usr) return;
			return usr.split("@")[0].replace(".", " ");
		},

		handleMessagePopover: function (oEvent) {
			oMessagePopover.toggle(oEvent.getSource());
		},
		_showPopMessage: function (aError) {
			var oLink = new Link({
				text: "Show more information",
				href: "http://sap.com",
				target: "_blank"
			});
			
			
			let fDesFormatter = function (aLogData){
				let sDes = "<ul>"
					+ aLogData.map((oLog) => "<li>" +  oLog.Message + "</li>").join("")
				+ "</ul>";
				
				return sDes;
			};

			var oMessageTemplate = new MessageItem({
				type: '{descriptionModel>type}',
				title: '{descriptionModel>title}',
				activeTitle: "{descriptionModel>active}",
				description: {
					path: 'descriptionModel>description',
					formatter: fDesFormatter
				},
				markupDescription: true,
				subtitle: '{descriptionModel>subtitle}',
				counter: '{descriptionModel>counter}'
			});

			oMessagePopover = new MessagePopover({
				items: {
					path: 'descriptionModel>/errorList',
					template: oMessageTemplate
				},
				activeTitlePress: function () {
					MessageToast.show('Active title is pressed');
				}
			});
			this.byId("idMsgPopoverBtn").addDependent(oMessagePopover);
		}
	});
});