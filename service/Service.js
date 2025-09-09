sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter) {
	"use strict";
	var _oController = null;
	var _oService = null;
	_oService = {
		init: function (oBaseController) {
			_oController = oBaseController;
		},
		
		getConfigurationData: function (sProjid, sPlant, sCocode, sActivity, sViewNm, sProresp){
			let aFilter = [];
			aFilter.push(new sap.ui.model.Filter("ViewNm", sap.ui.model.FilterOperator.EQ, sViewNm));
			aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, sCocode));
			aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, sPlant));
			aFilter.push(new sap.ui.model.Filter("Activity", sap.ui.model.FilterOperator.EQ, sActivity));
			aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, sProjid));
			aFilter.push(new sap.ui.model.Filter("R3system", sap.ui.model.FilterOperator.EQ, ""));
			aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, sProresp));

			let oModel = _oController.getOwnerComponent().getModel("Crmt");
			return new Promise((resolve, reject) => {
				oModel.read("/zviewdataSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});	
			});   
		},
		
		getFieldValue: function (sProjid, sPlant, sCocode, sActivity, sViewNm, sProresp, sFieldNm, sChecktable, sDomName){
			let aFilter = [];
			aFilter.push(new sap.ui.model.Filter("ViewNm", sap.ui.model.FilterOperator.EQ, sViewNm));
			aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, sCocode));
			aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, sPlant));
			aFilter.push(new sap.ui.model.Filter("Activity", sap.ui.model.FilterOperator.EQ, sActivity));
			aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, sProjid));
			aFilter.push(new sap.ui.model.Filter("R3system", sap.ui.model.FilterOperator.EQ, "NONE"));
			aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, sProresp));
			aFilter.push(new sap.ui.model.Filter("FieldNm", sap.ui.model.FilterOperator.EQ, sFieldNm));
			aFilter.push(new sap.ui.model.Filter("Checktable", sap.ui.model.FilterOperator.EQ, sChecktable));
			aFilter.push(new sap.ui.model.Filter("domname", sap.ui.model.FilterOperator.EQ, sDomName));

			let oModel = _oController.getOwnerComponent().getModel("Crmt");
			return new Promise((resolve, reject) => {
				oModel.read("/zviewdataSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});	
			});   
		},
		
		saveConfigurationData: function (oData){
			let oModel = _oController.getOwnerComponent().getModel("Crmt");
			return new Promise((resolve, reject) => {
				oModel.create("/zviewdataSet", oData,{
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});	
			});   
		},
		
		deleteConfigurationData: function (oPayload){
			let oModel = _oController.getOwnerComponent().getModel("Crmt");
			let sDeletePath = "/zviewdataSet(Mandt='" + encodeURIComponent(oPayload.Mandt) +
				"',Projid='" + encodeURIComponent(oPayload.Projid) +
				"',Cocode='" + encodeURIComponent(oPayload.Cocode) +
				"',Plant='" + encodeURIComponent(oPayload.Plant) +
				"',Activity='" + encodeURIComponent(oPayload.Activity) +
				"',ViewNm='" + encodeURIComponent(oPayload.ViewNm) +
				"',FieldNm='" + encodeURIComponent(oPayload.FieldNm) +
				"',RowNm='" + encodeURIComponent(oPayload.RowNm) +
				"',Value='" + encodeURIComponent(oPayload.Value) +
				"')";
			return new Promise((resolve, reject) => {
				oModel.remove(sDeletePath, {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});	
			});   
		},
		

		getR3ConfigurationData: function (sViewname, sCocode, sPlant, sActivity, sProjid, sR3System) {
			let aFilter = [];
			aFilter.push(new sap.ui.model.Filter("ViewNm", sap.ui.model.FilterOperator.EQ, sViewname));
			aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, sCocode));
			aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, sPlant));
			aFilter.push(new sap.ui.model.Filter("Activity", sap.ui.model.FilterOperator.EQ, sActivity));
			aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, sProjid));
			aFilter.push(new sap.ui.model.Filter("R3system", sap.ui.model.FilterOperator.EQ, "NONE")); // pass r3 system later
			
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Crmt");
				oModel.read("/zviewdataSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getViewFieldSet: function (sActivity) {
			let aFilter = [];
			if (sActivity) {
				aFilter.push(new sap.ui.model.Filter("Activity", sap.ui.model.FilterOperator.EQ, sActivity));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Crmt");
				oModel.read("/zviewfieldSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllProcessIndependentConfiguration: function (Proresp){
			let aFilter = [];
			if (Proresp) {
				aFilter.push(new sap.ui.model.Filter("Proresp", sap.ui.model.FilterOperator.EQ, Proresp));
			}
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.read("/process_independentSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		

		getAllReport: function (Projid, Plant, Legal, Cocode, Bmsprocess) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Bmsprocess) {
				aFilter.push(new sap.ui.model.Filter("Proresp", sap.ui.model.FilterOperator.EQ, Bmsprocess));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Report");
				oModel.read("/zreportSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		createQuestionResponseFreeze: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponseFreeze");
				oModel.create("/qresfreeze_signoffSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		updateQuestionResponseFreeze: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponseFreeze");
				let sPath = "/" + _oController.getOwnerComponent().getModel("QuestionResponseFreeze").createKey("qresfreeze_signoffSet", oPayload);
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllQuestionResponseFreeze: function (Projid, Plant, Legal, Cocode, Bmsprocess) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (Bmsprocess) {
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, Bmsprocess));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponseFreeze");
				oModel.read("/qresfreeze_signoffSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllQuestionProcessProcessTable: function (sTemplate) {
			let aFilter = [];
			if (sTemplate) {
				aFilter.push(new sap.ui.model.Filter("Program", sap.ui.model.FilterOperator.EQ, sTemplate));
			}
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/prog_processSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		createQuestionResponse: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.create("/xRB4RxCARA_C_QRES_SCOPE", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		updateQuestionResponse: function (oKeyObj, oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				let sPath = "/" + _oController.getOwnerComponent().getModel("QuestionResponse").createKey("xRB4RxCARA_C_QRES_SCOPE", oKeyObj);

				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		createResponseAttachment: function (oPayload) {
			return new Promise((resolve, reject) => {
				let sSlug =
				`${oPayload.Projid};${oPayload.Legal};${oPayload.Cocode};${oPayload.Plant};${oPayload.Bmsprocess};${oPayload.L3Id};${oPayload.SubscenarioId};${oPayload.Solmanid};${oPayload.Quescounter};${oPayload.Version};;${oPayload.Filename}`;
				var xhr = new XMLHttpRequest();
			
				xhr.open('POST', '/sap/opu/odata/RB4R/CARA_U_QUES_RESPONSE_SRV/ques_responseSet', true);
				xhr.setRequestHeader("SLUG", sSlug)
				xhr.setRequestHeader("x-csrf-token", _oController.getOwnerComponent().getModel("QuestionResponse").getSecurityToken());
				xhr.onload = () => {
					resolve();
				};
				xhr.onerror = function () {
					reject();
				};
				
				xhr.send(oPayload.fileBlob);
			});
		},

		updateResponseAttachment: function (oPayload) {
			let sPath = "/" + _oController.getOwnerComponent().getModel("QuestionResponse").createKey("ques_responseSet", oPayload);
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.update(sPath, oPayload,  {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		deleteResponseAttachment: function (oPayload) {
			let sPath = "/" + _oController.getOwnerComponent().getModel("QuestionResponse").createKey("ques_responseSet", oPayload) + "/$value";
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.update(sPath, {}, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		
		getAllQuestionResponse: function (Projid, Plant, Legal, Cocode, Bmsprocess) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (Bmsprocess) {
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, Bmsprocess));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.read("/xRB4RxCARA_C_QRES_SCOPE", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllResponseAttachment: function (Projid, Plant, Legal, Cocode, Bmsprocess, SubscenarioId, L3Id, Solmanid, Quescounter) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (Bmsprocess) {
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, Bmsprocess));
			}
			if (SubscenarioId) {
				aFilter.push(new sap.ui.model.Filter("SubscenarioId", sap.ui.model.FilterOperator.EQ, SubscenarioId));
			}
			if (L3Id) {
				aFilter.push(new sap.ui.model.Filter("L3Id", sap.ui.model.FilterOperator.EQ, L3Id));
			}
			if (Solmanid) {
				aFilter.push(new sap.ui.model.Filter("Solmanid", sap.ui.model.FilterOperator.EQ, Solmanid));
			}
			if (Quescounter) {
				aFilter.push(new sap.ui.model.Filter("Quescounter", sap.ui.model.FilterOperator.EQ, Quescounter));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.read("/ques_responseSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},


		createAttachmentMaintQues: function (oPayload) {
			return new Promise((resolve, reject) => {
				let sSlug =
				`${oPayload.Quescounter};${oPayload.L3vOccId};${oPayload.L3OccId};${oPayload.L2OccId};${oPayload.Version};${oPayload.Filename}`;
				var xhr = new XMLHttpRequest();
			
				xhr.open('POST', '/sap/opu/odata/RB4R/CARA_U_QUES_MASTER_SRV/qmas_attachSet', true);
				xhr.setRequestHeader("SLUG", sSlug)
				xhr.setRequestHeader("x-csrf-token", _oController.getOwnerComponent().getModel("QuestionMaster").getSecurityToken());
				xhr.onload = () => {
					resolve();
				};
				xhr.onerror = function () {
					reject();
				};
				
				xhr.send(oPayload.fileBlob);
			});
		},

		deleteAttachmentMaintQues: function (sKey) {
			let sPath = "/" + sKey + "/$value";
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.update(sPath, {}, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		
		fetchAttachmentMaintQues: function (L3vOccId, L3OccId, L2OccId, Quescounter) {
			let aFilterMaintQUes = [];	
			aFilterMaintQUes.push(new sap.ui.model.Filter("L3vOccId", sap.ui.model.FilterOperator.EQ, L3vOccId));
			aFilterMaintQUes.push(new sap.ui.model.Filter("L3OccId", sap.ui.model.FilterOperator.EQ, L3OccId));
			aFilterMaintQUes.push(new sap.ui.model.Filter("L2OccId", sap.ui.model.FilterOperator.EQ, L2OccId));
			aFilterMaintQUes.push(new sap.ui.model.Filter("Quescounter", sap.ui.model.FilterOperator.EQ, Quescounter));
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/qmas_attachSet", {
					filters: aFilterMaintQUes,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
 
		getAllResponseStatus: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionResponse");
				oModel.read("/quest_resp_statSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllUser: function (Projid, Cocode, Plant, Bmsprocess, Userid) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			/*if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}*/
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (Bmsprocess) {
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, Bmsprocess));
			}
			/*if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Subprocess", sap.ui.model.FilterOperator.EQ, Subprocess));
			}*/
			aFilter.push(new sap.ui.model.Filter("Userid", sap.ui.model.FilterOperator.EQ, Userid));

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("UserMatrix");
				oModel.read("/user_matrixSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllUploadedScopeData: function (Projid, Legal, Cocode, Plant) {
			let aFilter = [];
			if (Projid) {
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Legal) {
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode) {
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant) {
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				oModel.read("/celonis_uplSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		uploadScope: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				oModel.create("/scopefile_uplSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		batchUploadScope: function (aPayload, fProgressCallback, fFinishCallback) {
			let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
			let mAllChangeSet = new Set();
			const iMaxPendingBatch = 1;

			// Start a batch request
			oModel.setUseBatch(true);

			aPayload.forEach((oPayload, iIndex) => {
				let sChangeSetId = `changeSet-${Math.floor(iIndex / 100)}`;
				mAllChangeSet.add(sChangeSetId);
			});
			let aAllChangeSet = [...mAllChangeSet];
				
			oModel.setDeferredGroups(oModel.getDeferredGroups().concat(aAllChangeSet));
			aPayload.forEach((oPayload, iIndex) => {
				let sChangeSetId = `changeSet-${Math.floor(iIndex / 50000)}`;
				mAllChangeSet.add(sChangeSetId);

				oModel.createEntry("/scopefile_uplSet", {
					properties: oPayload,
					groupId : sChangeSetId
				});
			});

			let aCurrentPendingPromise = [];
			let iIndex = 0;

			let genericPromiseHandler = function () {
				if (aCurrentPendingPromise.length < iMaxPendingBatch && iIndex < aAllChangeSet.length) {

					// setTimeout(function(){ 
					let sChangSetId = aAllChangeSet[iIndex];
					++iIndex;

					let oPromiseSubmitData = new Promise((resolve, reject) => {
							oModel.submitChanges({
								groupId: sChangSetId,
								success: function (oRes) {
									resolve(oRes);
								},
								error: function (oError) {
									reject(oError);
								}
							})
						})
						.then((oRes) => {
							fProgressCallback(oRes);
						}, (oError) => { console.log("Error");})
						.finally(() => {
							let iRemoveIndex = aCurrentPendingPromise.indexOf(oPromiseSubmitData);
							if (iRemoveIndex > -1) { // only splice array when item is found
								aCurrentPendingPromise.splice(iRemoveIndex, 1); // 2nd parameter means remove one item only
							};
							
							if (iIndex === aAllChangeSet.length){
								fFinishCallback();
							} else {
								genericPromiseHandler();	
							}
						})
					aCurrentPendingPromise.push(oPromiseSubmitData);
					// } , 10000);
				}
			};

			genericPromiseHandler();
			// genericPromiseHandler();
			// genericPromiseHandler();
		},

		getAllQuestionCategory: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/ques_categorySet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},


		getAllWorkStream: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/workstreamSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllSubteam: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zprorespSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllProcessLevel: function (sBms, sBmsProcess) {
			let aFilter = [];
			if (sBms) {
				aFilter.push(new sap.ui.model.Filter("Bms", sap.ui.model.FilterOperator.EQ, sBms));
			}
			if (sBmsProcess) {
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, sBmsProcess));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/process_levelSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},

		getAllQuestion: function (sRolloutProgram, sProcessTable, sL3id, sSolmanid, sSubscenarioId) {
			let aFilter = [];
			if (sRolloutProgram) {
				aFilter.push(new sap.ui.model.Filter("Rolloutprogram", sap.ui.model.FilterOperator.EQ, sRolloutProgram));
			}
			if (sProcessTable){
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, sProcessTable));
			}
			if (sL3id){
				aFilter.push(new sap.ui.model.Filter("L3id", sap.ui.model.FilterOperator.EQ, sL3id));
			}
			if (sSolmanid){
				aFilter.push(new sap.ui.model.Filter("Solmanid", sap.ui.model.FilterOperator.EQ, sSolmanid));
			}
			if (sSubscenarioId){
				aFilter.push(new sap.ui.model.Filter("SubscenarioId", sap.ui.model.FilterOperator.EQ, sSubscenarioId));
			}
			
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/ques_masterSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		
		createQuestion: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.create("/ques_masterSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateQuestion: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.update("/ques_masterSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllProcessTable: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zprorespSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getAllBussinessProcessBmsProcessTable: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zbmsprocessSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getAllBussinessProcessProcessTable: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zprorespSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getAllComponent: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zcompSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		/* =========================================================== */
		/* Maintain Config Node                                      */
		/* =========================================================== */
		getAllConfig: function (oQueryParam = {}) {
			let aFilter = [];
			for (let sProperty in oQueryParam) {
				if (!Array.isArray(oQueryParam[sProperty])) {
					aFilter.push(
						new sap.ui.model.Filter(sProperty, sap.ui.model.FilterOperator.EQ, oQueryParam[sProperty])
					);
				} else {
					if (oQueryParam[sProperty].length === 0) {
						continue;
					}

					let aFilterList = oQueryParam[sProperty].map(function (sValue) {
						return new Filter({
							path: sProperty,
							operator: FilterOperator.EQ,
							value1: sValue
						});
					});
					var oArrayFilter = new Filter({
						filters: aFilterList,
						and: false // Use OR
					});

					aFilter.push(oArrayFilter);
				}
			}
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zconfigSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateConfig: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				let sPath = "/zconfigSet('" + oPayload['SerNo'] + "')";
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createConfig: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.create("/zconfigSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		/* =========================================================== */
		/* Master config                                              */
		/* =========================================================== */
		getAllMasterConfig: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/znodeSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllConfigFreq: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zconfigfreqSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllCategory: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zcategorySet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllSystem: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zsystemSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllConfigure: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zconfigureSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllTeam: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zteamSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllAction: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zactionSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getTeamConfig: function (sAction) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zteamconfigSet", {
					filters: [new Filter("Action", FilterOperator.EQ, sAction)],
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});

		},

		getReleaseDetail: function (sTemplate, sTemplateRef, sMode, sSolmanIdFrom, sSolmanIdTo) {
			var aFilters1 = [];
			var filter1 = new sap.ui.model.Filter("template_no", sap.ui.model.FilterOperator.EQ, sTemplate);
			var filter2 = new sap.ui.model.Filter("button", sap.ui.model.FilterOperator.EQ, sMode);

			aFilters1.push(filter1);
			aFilters1.push(filter2);

			if (sMode === 'C') {
				var filter4 = new sap.ui.model.Filter("template_nof", sap.ui.model.FilterOperator.EQ, sTemplateRef);
				var filter5 = new sap.ui.model.Filter("solmanidf", sap.ui.model.FilterOperator.EQ, sSolmanIdFrom);
				var filter6 = new sap.ui.model.Filter("solmanidt", sap.ui.model.FilterOperator.EQ, sSolmanIdTo);

				aFilters1.push(filter4);
				aFilters1.push(filter5);
				aFilters1.push(filter6);
			} else {
				var filter3 = new sap.ui.model.Filter("solmanid", sap.ui.model.FilterOperator.EQ, sSolmanIdFrom);
				aFilters1.push(filter3);
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				//oModel.read("/ZPROCESS_CUST_EN", {
				oModel.read("/xRB4RxC_AssignProcessToActvt", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllReleaseDetail: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				oModel.read("/zreleaseSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createReleaseDetail: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				oModel.create("/zreleaseSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		deleteReleaseDetail: function (sPath) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				oModel.remove(sPath, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getFieldVal: function (sActivity, sViewNm, sFieldNm) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				let aFilter = [];

				if (sActivity){
					aFilter.push(new Filter("Activity", sap.ui.model.FilterOperator.EQ, sActivity));
				}
				if (sViewNm){
					aFilter.push(new Filter("ViewNm", sap.ui.model.FilterOperator.EQ, sViewNm));
				}
				if (sFieldNm){
					aFilter.push(new Filter("FieldNm", sap.ui.model.FilterOperator.EQ, sFieldNm));
				}
				

				oModel.read("/zfieldvalSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						resolve([]);
					}
				});
			});

		},
		getFieldClassify: function (sActivity) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				oModel.read("/zfieldclassifySet", {
					filters: [new Filter("Activity", FilterOperator.EQ, sActivity)],
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllTemplate: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				oModel.read("/ztemplateSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllBussinessProcessTemplate: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/ztemplateSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getProcess: function (sTemplate, sSolmanId) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProcessToActivity");
				let aFilter = [];
				if (sTemplate) {
					aFilter.push(new sap.ui.model.Filter("Bms", sap.ui.model.FilterOperator.EQ, sTemplate));
				}
				if (sSolmanId) {
					aFilter.push(new sap.ui.model.Filter("Solmanid", sap.ui.model.FilterOperator.EQ, sSolmanId));
				}
				oModel.read("/zprocessidSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllBussinessProcess: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/ZprocessSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateBussinessProcess: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				let sUpdatePath = oModel.createKey("/ZprocessSet", {
					Solmanid: oPayload['Solmanid']
				});
				oModel.update(sUpdatePath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getReportData: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Report");
				oModel.read("/zreportSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllVertical: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zverticalSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllPlanType: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zplanttypeSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getAllGb: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zgbidSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllLegal: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zlegalSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createRolloutProject: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.create("/zrolloutprojectSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllRolloutProject: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zrolloutprojectSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateRolloutProject: function (oPayload) {
			return new Promise((resolve, reject) => {
				let sPath = "/zrolloutprojectSet(GbId='" + oPayload['GbId'] + "',Plant='" + oPayload['Plant'] + "',Projid='" +
					oPayload['Projid'] + "',Cocode='" + oPayload['Cocode'] + "',Legal='" + encodeURIComponent(oPayload['Legal']) +
					"',R3plant='" + oPayload['R3plant'] + "',Srcsys='" + oPayload['Srcsys'] + "',SalesorgR3='" + oPayload['SalesorgR3'] + 
					"',DivisionR3='" + oPayload['DivisionR3'] + "',DistriChR3='" + oPayload['DistriChR3'] + 
					"',PurOrgR3='" + oPayload['PurOrgR3'] + "',WarehouseR3='" + oPayload['WarehouseR3'] + "',WarehouseS4='" + oPayload['WarehouseS4'] + "')";
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		deleteRolloutProject: function (sPath) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.remove(sPath, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getRolloutProjectKeyField: function () {
			return _oService.getEntityKeyFieldName("ProjectMaster", "zrolloutproject");
		},
		getAllShirtSize: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zshirtsizeSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllSourceSystem: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zsrcsysSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllProjectTemplate: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/ztemplateSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllDesSystem: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ProjectMaster");
				oModel.read("/zdessysSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllMapProcess: function (sProject, sTemplate, sLegal, sPlant) {
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, sProject);
				aFilters1.push(filter1);
				var filter2 = new sap.ui.model.Filter("Bms", sap.ui.model.FilterOperator.EQ, sTemplate);
				aFilters1.push(filter2);
				var filter3 = new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, sLegal);
				aFilters1.push(filter3);
				var filter4 = new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, sPlant);
				aFilters1.push(filter4);

				let oModel = _oController.getOwnerComponent().getModel("MapProcessToPlant");
				oModel.read("/zmapprocessSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createMapProcess: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("MapProcessToPlant");
				oModel.create("/zmapprocessSet", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllRolloutAnalysis: function (sTemplate) {
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Template", sap.ui.model.FilterOperator.EQ, sTemplate);
				aFilters1.push(filter1);
				let oModel = _oController.getOwnerComponent().getModel("ImgMaster");
				oModel.read("/zanalysisSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		getErrorMessage: function (oError) {
			let oResError = JSON.parse(oError.responseText);
			return oResError.error.message.value;
		},

		getEntityKeyFieldName: function (sModel, sEntity) {
			let oEntityType = _oController.getOwnerComponent().getModel(sModel).getServiceMetadata().dataServices.schema[0].entityType;
			for (let oEntity of oEntityType) {
				if (oEntity.name === sEntity) {
					return oEntity.key.propertyRef.map((oPropertyReft) => oPropertyReft.name);
				}
			}
			return []; // Return empty key fields
		},
		
		getTableScopeData: function (Projid, Legal, Cocode, Plant, Template, BmsProc){
			let aFilter = [];
			if (Projid){
				aFilter.push(new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.EQ, Projid));
			}
			if (Legal){
				aFilter.push(new sap.ui.model.Filter("Legal", sap.ui.model.FilterOperator.EQ, Legal));
			}
			if (Cocode){
				aFilter.push(new sap.ui.model.Filter("Cocode", sap.ui.model.FilterOperator.EQ, Cocode));
			}
			if (Plant){
				aFilter.push(new sap.ui.model.Filter("Plant", sap.ui.model.FilterOperator.EQ, Plant));
			}
			if (BmsProc){
				aFilter.push(new sap.ui.model.Filter("Bmsprocess", sap.ui.model.FilterOperator.EQ, BmsProc));
			}
			if (Template){
				aFilter.push(new sap.ui.model.Filter("Bms", sap.ui.model.FilterOperator.EQ, Template));
			}
			
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				oModel.read("/celonis_uplSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		updateScope: function (oKeyObj, oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				let sPath = "/" + _oController.getOwnerComponent().getModel("ScopeUpload").createKey("celonis_uplSet", oKeyObj);
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateWorkflow: function (oKeyObj, oPayload){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				let sPath = "/celonis_notifySet(Projid='" + encodeURIComponent(oKeyObj.Projid) +
					"',Legal='" + encodeURIComponent(oKeyObj.Legal) +
					"',Cocode='" + encodeURIComponent(oKeyObj.Cocode) +
					"',Plant='" + encodeURIComponent(oKeyObj.Plant) +
					"',Subteam='" + "" +
					"',Bmsprocess='" + encodeURIComponent(oKeyObj.Bmsprocess) +
					"')";
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});	
		},
		getWaveData: function () {

		},
		getAllQueResSel: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("ScopeUpload");
				oModel.read("/qres_selectionSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getAllBussinessProcessSolutions: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zsolutionSet", {
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getBranchData: function(solId){
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Solutionid", sap.ui.model.FilterOperator.EQ, solId);
				aFilters1.push(filter1);
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zbranchSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getScopeData: function(solId){
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Solutionid", sap.ui.model.FilterOperator.EQ, solId);
				aFilters1.push(filter1);
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zscopeSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getSiteData: function(solId){
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Solutionid", sap.ui.model.FilterOperator.EQ, solId);
				aFilters1.push(filter1);
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zsiteSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllProcTypData: function(solId){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zprocesstypeSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getModelData: function(solId, brnId, scpId, sitId, tbl, tmp, typ){
			return new Promise((resolve, reject) => {
				var aFilters1 = [];
				var filter1 = new sap.ui.model.Filter("Solutionid", sap.ui.model.FilterOperator.EQ, solId);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Branchid", sap.ui.model.FilterOperator.EQ, brnId);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Scopeid", sap.ui.model.FilterOperator.EQ, scpId);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Siteid", sap.ui.model.FilterOperator.EQ, sitId);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Processtable", sap.ui.model.FilterOperator.EQ, tbl);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Processtemplate", sap.ui.model.FilterOperator.EQ, tmp);
				aFilters1.push(filter1);
				var filter1 = new sap.ui.model.Filter("Processtype", sap.ui.model.FilterOperator.EQ, typ);
				aFilters1.push(filter1);
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zmodeldataSet", {
					filters: aFilters1,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getLastestJobInfo: function(){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("BusinessProcessMaster");
				oModel.read("/zjobstatusSet", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllProcessExlanation: function (sOccId, sLevelId) {
			return new Promise((resolve, reject) => {
				var aFilters = [];
				var filter1 = new sap.ui.model.Filter("ProcessOccId", sap.ui.model.FilterOperator.EQ, sOccId);
				aFilters.push(filter1);
				var filter2 = new sap.ui.model.Filter("LevelId", sap.ui.model.FilterOperator.EQ, sLevelId);
				aFilters.push(filter2);
				let oModel = _oController.getOwnerComponent().getModel("QuestionMaster");
				oModel.read("/process_explSet", {
					filters: aFilters,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getAllProcessExlanationAttachment: function (sOccId, sLevelId) {
			return new Promise((resolve, reject) => {
				var aFilters = [];
				var filter1 = new sap.ui.model.Filter("Occid", sap.ui.model.FilterOperator.EQ, sOccId);
				aFilters.push(filter1);
				var filter2 = new sap.ui.model.Filter("LevelId", sap.ui.model.FilterOperator.EQ, sLevelId);
				aFilters.push(filter2);
				let oModel = _oController.getOwnerComponent().getModel("Explanation");
				oModel.read("/process_explSet", {
					filters: aFilters,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createExplanationAttachment: function (oPayload) {
			return new Promise((resolve, reject) => {
				let sSlug =
				`${oPayload.Occid};${oPayload.LevelId};${oPayload.Filename}`;
				var xhr = new XMLHttpRequest();
			
				xhr.open('POST', '/sap/opu/odata/RB4R/CARA_U_QUES_EXPLANATION_SRV/process_explSet', true);
				xhr.setRequestHeader("SLUG", sSlug)
				xhr.setRequestHeader("x-csrf-token", _oController.getOwnerComponent().getModel("Explanation").getSecurityToken());
				xhr.onload = () => {
					resolve();
				};
				xhr.onerror = function () {
					reject();
				};
				
				xhr.send(oPayload.fileBlob);
			});
		},

		deleteExplanationAttachment: function (sKey) {
			let sPath = "/" + sKey + "/$value";
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Explanation");
				oModel.update(sPath, {}, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		
		saveExplnLinks: function(aExplLinksList, oProcessObj){
			let that = this, batchChangesSave = [], oModel = _oController.getOwnerComponent().getModel("Explanation");
			 for(var i=0; i<aExplLinksList.length; i++){
                let oPayload = {
                        "ProcessOccId": oProcessObj.OccId,
                        "LevelId": oProcessObj.LevelId,
                        "Description": aExplLinksList[i].Description,
                        "Link": aExplLinksList[i].Link,
                        "Rowno": ""+i
                };
                batchChangesSave.push(
					new Promise((resolve, reject) => {
						oModel.create("/process_linkSet", oPayload, {
							success: function (oData) {
								resolve(oData.results);
							},
							error: function (oError) {
								reject(oError);
							}
						})
					})
				);
            }
            return Promise.all(batchChangesSave);
		}, 
		
		getExplLinks: function(oProcessObj){
			let aFilter = [];
			if (oProcessObj) {
				aFilter.push(new sap.ui.model.Filter("ProcessOccId", sap.ui.model.FilterOperator.EQ, oProcessObj.OccId));
				aFilter.push(new sap.ui.model.Filter("LevelId", sap.ui.model.FilterOperator.EQ, oProcessObj.LevelId));
			}
			let oModel = _oController.getOwnerComponent().getModel("Explanation");
			return new Promise((resolve, reject) => {
				oModel.read("/process_linkSet", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		}, 
		
		deleteExplLinks: function(aDeleteLinksList){
			let that = this, batchChangesDelete = [], oModel = _oController.getOwnerComponent().getModel("Explanation");
			 for(var i=0; i<aDeleteLinksList.length; i++){
               let oPayload = {
                       "ProcessOccId": aDeleteLinksList[i].ProcessOccId,
                       "LevelId": aDeleteLinksList[i].LevelId,
                       "Rowno": aDeleteLinksList[i].Rowno
                       //"Description": aExplLinksList[i].Description,
                       //"Link": aExplLinksList[i].Link,
               };
               let sPath = "/" + oModel.createKey("process_linkSet", oPayload);
               batchChangesDelete.push(
					new Promise((resolve, reject) => {
						oModel.remove(sPath, {
							success: function (oData) {
								resolve(oData);
							},
							error: function (oError) {
								reject(oError);
							}
						});
					})
				);
           }
           return Promise.all(batchChangesDelete);
		},
		
		getAllStructModels: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				oModel.read("/StructureMaster", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getStructDet: function(modObj){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				let sPath = "/" + _oController.getOwnerComponent().getModel("Structure").createKey("StructureMaster", modObj) + "/to_strudetail";
				oModel.read(sPath, {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createStructMaster: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				oModel.create("/StructureMaster", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		updateStructMaster: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				let sPath = "/" + _oController.getOwnerComponent().getModel("Structure").createKey("StructureMaster", oPayload);
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		deleteStrucMaster: function (oPayload){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				let sPath = "/" + _oController.getOwnerComponent().getModel("Structure").createKey("StructureMaster", oPayload);
				oModel.remove(sPath, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		createStrucDetail: function (sStrucMasterKey, oPayload){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				oModel.create("/" + sStrucMasterKey + "/to_strudetail", oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		updateStructDetail: function (oPayload) {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				let sPath = "/" + _oController.getOwnerComponent().getModel("Structure").createKey("StructureDetail", oPayload);
				oModel.update(sPath, oPayload, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},

		deleteStrucDetail: function (oPayload){
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				let sPath = "/" + _oController.getOwnerComponent().getModel("Structure").createKey("StructureDetail", oPayload);
				oModel.remove(sPath, {
					success: function (oData) {
						resolve(oData);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		},
		getStructConfig: function(Ub){
			let aFilter = [];
			if (Ub) {
				aFilter.push(new sap.ui.model.Filter("Ub", sap.ui.model.FilterOperator.EQ, Ub));
			}

			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				oModel.read("/StructureConfig", {
					filters: aFilter,
					success: function (oData) {
						resolve(oData.results);
					}.bind(this),
					error: function (oError) {
						reject(oError);
					}.bind(this)
				});
			});
		},
		getAllStructGbs: function () {
			return new Promise((resolve, reject) => {
				let oModel = _oController.getOwnerComponent().getModel("Structure");
				oModel.read("/StructureUBGB", {
					success: function (oData) {
						resolve(oData.results);
					},
					error: function (oError) {
						reject(oError);
					}
				});
			});
		}

	}
	return _oService;

});